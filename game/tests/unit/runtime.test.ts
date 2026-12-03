// The runtime around the Flash layer: the order of one tick (docs/architecture.md, "Flash's frame sequence"),
// classes linked to library symbols (timelineLinks.ts, runtime/registry.ts) and where a SWF's assets are.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { DisplayObject } from '../../src/flash/display/DisplayObject';
import { MovieClip, type LayerState, type TimelineHost } from '../../src/flash/display/MovieClip';
import { Shape } from '../../src/flash/display/Shape';
import { Sprite } from '../../src/flash/display/Sprite';
import { Stage } from '../../src/flash/display/Stage';
import { linkTimeline } from '../../src/flash/display/timelineLinks';
import { Event } from '../../src/flash/events/Event';
import { TimerEvent } from '../../src/flash/events/TimerEvent';
import { Matrix } from '../../src/flash/geom/Matrix';
import { Sound } from '../../src/flash/media/Sound';
import { Timer } from '../../src/flash/utils/Timer';
import { assetLocation } from '../../src/runtime/assets';
import { clock } from '../../src/runtime/clock';
import { clearReportedErrors, reportedErrors } from '../../src/runtime/errors';
import { queueForTick } from '../../src/runtime/later';
import { runTick } from '../../src/runtime/player';
import { linkAsset } from '../../src/runtime/registry';
import type { FrameOp, SpriteChar } from '../../src/runtime/timeline/format';

class Host implements TimelineHost {
  scripts = true;
  create(_charId: number): DisplayObject {
    return new Shape();
  }
  style(o: DisplayObject, s: LayerState): void {
    if (s.m) o._setMatrix(new Matrix(...s.m), false);
    if (s.name !== undefined) o.name = s.name;
  }
}

function def(frames: FrameOp[][]): SpriteChar {
  return { t: 'sprite', frames, labels: {} };
}

const listeners: [DisplayObject, string, (e: Event) => void][] = [];
function listen(o: DisplayObject, type: string, fn: (e: Event) => void): void {
  o.addEventListener(type, fn);
  listeners.push([o, type, fn]);
}

beforeEach(() => {
  clock.reset();
  clearReportedErrors();
});
afterEach(() => {
  for (const [o, type, fn] of listeners.splice(0)) o.removeEventListener(type, fn);
});

describe('one tick', () => {
  it('queued events, then timers, then playheads, then enterFrame, then the new frame', () => {
    const stage = new Stage(600, 600);
    const holder = new Sprite(); // the walk reaches clips inside any container
    const mc = new MovieClip();
    mc._attachTimeline(new Host(), def([[], [{ place: 1, char: 1 }]]));
    holder.addChild(mc);
    stage.addChild(holder);
    const log: string[] = [];
    queueForTick(() => log.push('queued'), 'test');
    const t = new Timer(10, 1);
    t.addEventListener(TimerEvent.TIMER, () => log.push('timer'));
    t.start();
    listen(mc, Event.ENTER_FRAME, () =>
      log.push(`enterFrame frame ${mc.currentFrame}, ${mc.numChildren} children`),
    );
    runTick(stage);
    expect(log).toEqual(['queued', 'timer', 'enterFrame frame 2, 0 children']);
    expect(mc.numChildren).toBe(1);
  });

  it('a clip made before the playheads move shows its first frame this tick', () => {
    const stage = new Stage(600, 600);
    const host = new Host();
    let made: MovieClip | null = null;
    queueForTick(() => {
      made = new MovieClip();
      made._attachTimeline(host, def([[], [], []]));
      stage.addChild(made);
    }, 'test');
    runTick(stage);
    expect(made!.currentFrame).toBe(1);
    runTick(stage);
    expect(made!.currentFrame).toBe(2);
  });

  it('a clip off the display list does not play', () => {
    const stage = new Stage(600, 600);
    const mc = new MovieClip();
    mc._attachTimeline(new Host(), def([[], []]));
    runTick(stage);
    expect(mc.currentFrame).toBe(1);
  });

  it('an error in a listener is reported and the tick goes on', () => {
    const stage = new Stage(600, 600);
    const mc = new MovieClip();
    mc._attachTimeline(new Host(), def([[], [{ place: 1, char: 1 }]]));
    stage.addChild(mc);
    listen(mc, Event.ENTER_FRAME, () => {
      throw new Error('boom');
    });
    runTick(stage);
    expect(reportedErrors().map((e) => e.where)).toEqual(['enterFrame listener']);
    expect(mc.numChildren).toBe(1);
  });
});

describe('classes linked to library symbols', () => {
  const frames: FrameOp[][] = [
    [
      { place: 2, char: 1, name: 'bar' },
      { place: 1, char: 1, name: 'back' },
    ],
    [{ place: 3, char: 1, name: 'late' }],
  ];

  it('a MovieClip class gets the timeline and its named children in the constructor', () => {
    class Hud extends MovieClip {
      bar!: DisplayObject | null; // declared without an initialiser, as port-conventions.md says
      seen: DisplayObject | null;
      constructor() {
        super();
        this.seen = this.bar; // reachable right after super(), as in Flash
      }
    }
    linkTimeline(Hud, new Host(), def(frames));
    const hud = new Hud();
    expect(hud.totalFrames).toBe(2);
    expect(hud.numChildren).toBe(2);
    expect(hud.getChildAt(0).name).toBe('back'); // depth order
    expect(hud.bar).toBe(hud.getChildByName('bar'));
    expect(hud.seen).toBe(hud.bar);
  });

  it('a field initialiser runs after the timeline and undoes the name (trap 20)', () => {
    class Wrong extends MovieClip {
      bar: DisplayObject | null = null;
    }
    linkTimeline(Wrong, new Host(), def(frames));
    const w = new Wrong();
    expect(w.getChildByName('bar')).not.toBeNull();
    expect(w.bar).toBeNull();
  });

  it('a subclass of a linked class gets its timeline', () => {
    class Art extends MovieClip {}
    class Robot extends Art {}
    linkTimeline(Art, new Host(), def(frames));
    expect(new Robot().numChildren).toBe(2);
    expect(new MovieClip().numChildren).toBe(0);
  });

  it('a Sprite class gets the first frame as children', () => {
    class Panel extends Sprite {
      back!: DisplayObject | null;
    }
    linkTimeline(Panel, new Host(), def(frames));
    const p = new Panel();
    expect(p.numChildren).toBe(2);
    expect(p.back).toBe(p.getChildAt(0));
  });

  it('an embedded sound class gets its samples', () => {
    class Bang extends Sound {}
    class LoudBang extends Bang {}
    const buffer = {} as AudioBuffer;
    linkAsset(Bang, (s) => {
      s._buffer = buffer;
    });
    expect(new Bang()._buffer).toBe(buffer);
    expect(new LoudBang()._buffer).toBe(buffer);
    expect(new Sound()._buffer).toBeNull();
  });
});

describe('where the pipeline put a SWF', () => {
  it('maps a SWF URL to its folder and file name', () => {
    expect(assetLocation('assets/junk.swf')).toEqual({ base: 'assets/junk/', name: 'junk' });
    expect(assetLocation('assets/weapons/bazooka.swf?v=2')).toEqual({
      base: 'assets/weapons/bazooka/',
      name: 'bazooka',
    });
    expect(assetLocation('roborampage_original.swf')).toEqual({
      base: 'roborampage_original/',
      name: 'roborampage_original',
    });
    expect(() => assetLocation('waves.json')).toThrow('not a SWF');
  });
});
