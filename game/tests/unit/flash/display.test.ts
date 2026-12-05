// flash.display: the child list, its events, Flash's units, bounds, the pointer target and the timeline player,
// from Adobe's ActionScript 3 reference and the trap list (docs/port-conventions.md).
import { describe, expect, it } from 'vitest';
import { Event } from '../../../src/flash/events/Event';
import { DisplayObject } from '../../../src/flash/display/DisplayObject';
import {
  advanceTree,
  constructTree,
  MovieClip,
  nextTickStamp,
  type LayerState,
  type TimelineHost,
} from '../../../src/flash/display/MovieClip';
import { Shape } from '../../../src/flash/display/Shape';
import { Sprite } from '../../../src/flash/display/Sprite';
import { Stage } from '../../../src/flash/display/Stage';
import { Matrix } from '../../../src/flash/geom/Matrix';
import type { FrameOp, SpriteChar } from '../../../src/runtime/timeline/format';

describe('child list', () => {
  it('adds, moves between parents and keeps order', () => {
    const p = new Sprite();
    const q = new Sprite();
    const a = new Shape();
    const b = new Shape();
    const c = new Shape();
    p.addChild(a);
    p.addChild(b);
    p.addChildAt(c, 0);
    expect([0, 1, 2].map((i) => p.getChildAt(i))).toEqual([c, a, b]);
    q.addChild(a); // taken from p
    expect(a.parent).toBe(q);
    expect(p.numChildren).toBe(2);
    expect(p.getChildIndex(b)).toBe(1);
    p.setChildIndex(b, 0);
    expect(p.getChildAt(0)).toBe(b);
    p.swapChildren(b, c);
    expect(p.getChildAt(0)).toBe(c);
    expect(p.contains(p)).toBe(true);
    expect(p.contains(a)).toBe(false);
  });

  it('rejects bad indexes, strangers and cycles', () => {
    const p = new Sprite();
    const child = new Sprite();
    expect(() => p.addChildAt(new Shape(), 1)).toThrow(RangeError);
    expect(() => p.removeChild(new Shape())).toThrow();
    expect(() => p.getChildAt(0)).toThrow(RangeError);
    p.addChild(child);
    expect(() => child.addChild(p)).toThrow();
    expect(() => p.addChild(p)).toThrow();
  });

  it('finds children by name', () => {
    const p = new Sprite();
    const a = new Shape();
    a.name = 'wheel';
    p.addChild(a);
    expect(p.getChildByName('wheel')).toBe(a);
    expect(p.getChildByName('none')).toBeNull();
    expect(new Shape().name).toMatch(/^instance\d+$/);
  });
});

describe('child list events', () => {
  it('added bubbles; removed comes while the child is still in the list', () => {
    const p = new Sprite();
    const a = new Shape();
    const seen: string[] = [];
    p.addEventListener(Event.ADDED, (e) => seen.push(`added ${e.target === a}`));
    a.addEventListener(Event.REMOVED, () => seen.push(`removed parent=${a.parent === p}`));
    p.addChild(a);
    p.removeChild(a);
    expect(seen).toEqual(['added true', 'removed parent=true']);
  });

  it('addedToStage and removedFromStage reach every object below', () => {
    const stage = new Stage(100, 100);
    const p = new Sprite();
    const a = new Shape();
    p.addChild(a);
    const seen: string[] = [];
    for (const [o, n] of [
      [p, 'p'],
      [a, 'a'],
    ] as const) {
      o.addEventListener(Event.ADDED_TO_STAGE, () => seen.push(`+${n}`));
      o.addEventListener(Event.REMOVED_FROM_STAGE, () => seen.push(`-${n}`));
    }
    stage.addChild(p);
    expect(a.stage).toBe(stage);
    stage.removeChild(p);
    expect(seen).toEqual(['+p', '+a', '-p', '-a']);
    expect(a.stage).toBeNull();
  });
});

describe('units (trap 9)', () => {
  it('stores x and y in twips, truncated', () => {
    const s = new Shape();
    s.x = 0.123;
    expect(s.x).toBe(0.1);
    s.x = -0.123;
    expect(s.x).toBe(-0.1);
    s.y = NaN;
    expect(s.y).toBe(-107374182.4);
  });

  it('keeps rotation between −180 and 180, and scale apart from it', () => {
    const s = new Shape();
    s.rotation = 190;
    expect(s.rotation).toBeCloseTo(-170, 10);
    s.rotation = -180;
    expect(s.rotation).toBe(180);
    s.rotation = 360;
    expect(s.rotation).toBeCloseTo(0, 10);
    s.scaleX = -2;
    s.rotation = 90;
    expect(s.scaleX).toBe(-2);
    const m = s.transform.matrix;
    expect(m.a).toBeCloseTo(0, 10);
    expect(m.b).toBeCloseTo(-2, 10);
  });

  it('reads scale and rotation back from a matrix set by code', () => {
    const s = new Shape();
    const m = new Matrix();
    m.scale(2, 3);
    m.rotate(Math.PI / 6);
    m.translate(5, 7);
    s.transform.matrix = m;
    expect(s.scaleX).toBeCloseTo(2, 10);
    expect(s.scaleY).toBeCloseTo(3, 10);
    expect(s.rotation).toBeCloseTo(30, 10);
    expect(s.x).toBe(5);
  });
});

describe('bounds', () => {
  it('measures graphics in the parent and sizes by scale', () => {
    const p = new Sprite();
    const s = new Shape();
    s.graphics.beginFill(0xff0000);
    s.graphics.drawRect(10, 10, 20, 30);
    s.graphics.endFill();
    s.x = 5;
    p.addChild(s);
    const b = p.getBounds(p);
    expect([b.x, b.y, b.width, b.height]).toEqual([15, 10, 20, 30]);
    s.width = 40;
    expect(s.scaleX).toBe(2);
    expect(p.width).toBe(40);
  });

  it('an empty object has empty bounds at 0, 0', () => {
    const b = new Sprite().getBounds(null);
    expect([b.x, b.y, b.width, b.height]).toEqual([0, 0, 0, 0]);
  });
});

describe('pointer target', () => {
  it('is the topmost interactive object under the point', () => {
    const stage = new Stage(100, 100);
    const back = new Sprite();
    back.graphics.beginFill(0);
    back.graphics.drawRect(0, 0, 100, 100);
    back.graphics.endFill();
    const button = new Sprite();
    const face = new Shape();
    face.graphics.beginFill(0);
    face.graphics.drawRect(10, 10, 20, 20);
    face.graphics.endFill();
    button.addChild(face);
    stage.addChild(back);
    stage.addChild(button);
    expect(stage._hitTarget(15, 15)).toBe(button); // a Shape is not interactive: its parent takes the event
    expect(stage._hitTarget(50, 50)).toBe(back);
    // A container that takes no mouse events lets the objects below it take the event; only when none does it go
    // to the parent. The original's HUD depends on it: an alpha-0 overlay with mouseEnabled false covers the pause
    // button, and the button works in the projector.
    button.mouseEnabled = false;
    expect(stage._hitTarget(15, 15)).toBe(back);
    back.mouseEnabled = false;
    expect(stage._hitTarget(15, 15)).toBe(stage);
    expect(stage._hitTarget(50, 50)).toBe(stage);
  });

  it('a shape over an object belongs to its mouse-enabled parent and stops the search', () => {
    const stage = new Stage(100, 100);
    const parent = new Sprite();
    const below = new Sprite();
    below.graphics.beginFill(0);
    below.graphics.drawRect(0, 0, 50, 50);
    below.graphics.endFill();
    const cover = new Shape();
    cover.graphics.beginFill(0);
    cover.graphics.drawRect(0, 0, 50, 50);
    cover.graphics.endFill();
    parent.addChild(below);
    parent.addChild(cover);
    stage.addChild(parent);
    expect(stage._hitTarget(10, 10)).toBe(parent);
  });

  it('mouseChildren off makes the container the target', () => {
    const stage = new Stage(100, 100);
    const outer = new Sprite();
    const inner = new Sprite();
    inner.graphics.beginFill(0);
    inner.graphics.drawRect(0, 0, 10, 10);
    inner.graphics.endFill();
    outer.addChild(inner);
    stage.addChild(outer);
    expect(stage._hitTarget(5, 5)).toBe(inner);
    outer.mouseChildren = false;
    expect(stage._hitTarget(5, 5)).toBe(outer);
  });
});

// --- timeline ---------------------------------------------------------------------------------------------------

/** A host that makes a Shape for every character and applies only position and name. */
class FakeHost implements TimelineHost {
  scripts = true;
  created = 0;
  create(_charId: number): DisplayObject {
    this.created++;
    return new Shape();
  }
  style(o: DisplayObject, s: LayerState): void {
    if (!o._scriptedTransform && s.m) o._setMatrix(new Matrix(...s.m), false);
    if (s.name !== undefined) o.name = s.name;
  }
}

const m = (tx: number): [number, number, number, number, number, number] => [1, 0, 0, 1, tx, 0];

function clip(frames: FrameOp[][], extra: Partial<SpriteChar> = {}): { mc: MovieClip; host: FakeHost } {
  const host = new FakeHost();
  const mc = new MovieClip();
  mc._attachTimeline(host, { t: 'sprite', frames, labels: {}, ...extra });
  return { mc, host };
}

function step(mc: DisplayObject): void {
  nextTickStamp();
  advanceTree(mc);
  constructTree(mc);
}

const FRAMES: FrameOp[][] = [
  [
    { place: 1, char: 1, m: m(10), name: 'a' },
    { place: 3, char: 2 },
  ],
  [{ place: 1, move: true, m: m(20) }],
  [{ remove: 3 }, { place: 2, char: 1 }],
  [{ place: 1, move: true, char: 2 }],
];

describe('timeline player', () => {
  it('builds frame 1 at once, in depth order, and names children', () => {
    const { mc } = clip(FRAMES);
    expect(mc.currentFrame).toBe(1);
    expect(mc.totalFrames).toBe(4);
    expect(mc.numChildren).toBe(2);
    const a = mc._layerObject(1)!;
    expect(mc.getChildAt(0)).toBe(a);
    expect(a.x).toBe(10);
    expect(a.name).toBe('a');
    expect((mc as unknown as Record<string, unknown>).a).toBe(a);
  });

  it('moves, removes, inserts by depth and replaces', () => {
    const { mc } = clip(FRAMES);
    const a = mc._layerObject(1)!;
    step(mc);
    expect(mc.currentFrame).toBe(2);
    expect(a.x).toBe(20);
    step(mc);
    expect(mc._layerObject(3)).toBeUndefined();
    expect(mc.getChildIndex(mc._layerObject(2)!)).toBe(1); // depth 2 goes after depth 1
    step(mc);
    const replaced = mc._layerObject(1)!;
    expect(replaced).not.toBe(a);
    expect(replaced.x).toBe(20); // a replacement keeps the depth's matrix
    expect(replaced.name).toBe('a');
    step(mc);
    expect(mc.currentFrame).toBe(1); // loops
  });

  it('going back keeps the objects that the target frame shares', () => {
    const { mc, host } = clip(FRAMES);
    const a = mc._layerObject(1)!;
    step(mc);
    const made = host.created;
    mc.gotoAndStop(1);
    expect(mc._layerObject(1)).toBe(a);
    expect(a.x).toBe(10);
    expect(mc._layerObject(3)).toBeDefined();
    expect(host.created).toBe(made); // depth 3 was never removed, so nothing new
    expect(mc.isPlaying).toBe(false);
  });

  it('a code-moved child is no longer moved by the timeline', () => {
    const { mc } = clip(FRAMES);
    const a = mc._layerObject(1)!;
    a.x = 99;
    step(mc);
    expect(a.x).toBe(99);
  });

  it('labels, frame numbers in strings, clamping and an unknown label', () => {
    const { mc } = clip(FRAMES, { labels: { start: 0, end: 3 } });
    mc.gotoAndStop('end');
    expect(mc.currentFrame).toBe(4);
    expect(mc.currentLabel).toBe('end');
    mc.gotoAndStop('2');
    expect(mc.currentFrame).toBe(2);
    expect(mc.currentLabel).toBe('start');
    mc.gotoAndStop(99);
    expect(mc.currentFrame).toBe(4);
    expect(() => mc.gotoAndStop('nowhere')).toThrow('Frame label nowhere not found in scene.');
  });

  it('a frame with stop() stops the clip there', () => {
    const { mc } = clip(FRAMES, { stop: [2] });
    for (let i = 0; i < 10; i++) step(mc);
    expect(mc.currentFrame).toBe(3);
    expect(mc.isPlaying).toBe(false);
  });

  it('a child clip made this tick is not advanced again in the same tick', () => {
    const host = new FakeHost();
    const inner: SpriteChar = { t: 'sprite', frames: [[], [], []], labels: {} };
    host.create = () => {
      const c = new MovieClip();
      c._attachTimeline(host, inner);
      return c;
    };
    const mc = new MovieClip();
    mc._attachTimeline(host, { t: 'sprite', frames: [[], [{ place: 1, char: 1 }]], labels: {} });
    step(mc);
    const child = mc._layerObject(1) as MovieClip;
    expect(child.currentFrame).toBe(1);
    step(mc);
    expect(child.currentFrame).toBe(2);
  });
});
