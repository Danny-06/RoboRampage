import { beforeEach, describe, expect, it } from 'vitest';
import { Sprite } from '../../src/flash/display/Sprite';
import { Event } from '../../src/flash/events/Event';
import { MouseEvent } from '../../src/flash/events/MouseEvent';
import { Quadratic } from '../../src/fl/motion/easing/Quadratic';
import { Tween } from '../../src/fl/transitions/Tween';
import { TweenEvent } from '../../src/fl/transitions/TweenEvent';
import { Regular } from '../../src/fl/transitions/easing/Regular';
import { DelayedTween } from '../../src/game/com/miniclip/scrapattack/rendering/utils/DelayedTween';
import { MouseScrollDispatcher } from '../../src/lib/events/MouseScrollDispatcher';
import { clock } from '../../src/runtime/clock';

// Phase 6, batch 19: the library code: the easing curves, Adobe's Tween (by frames and by seconds), the game's
// DelayedTween on it, and the mouse wheel's scroll dispatcher.

beforeEach(() => clock.reset());

function ticks(n: number): void {
  for (let i = 0; i < n; i++) clock.advance();
}

/** A tween without FPS moves on the enterFrame of its own clip; the test sends those. */
function frames(n: number): void {
  const mc = (Tween as unknown as { _mc: Sprite })._mc;
  for (let i = 0; i < n; i++) mc.dispatchEvent(new Event(Event.ENTER_FRAME));
}

describe('easing', () => {
  it('Regular and Quadratic are the same curves: start, end and middle', () => {
    for (const E of [Regular, Quadratic]) {
      expect([E.easeIn(0, 10, 20, 4), E.easeIn(2, 10, 20, 4), E.easeIn(4, 10, 20, 4)]).toEqual([10, 15, 30]);
      expect([E.easeOut(2, 10, 20, 4), E.easeOut(4, 10, 20, 4)]).toEqual([25, 30]);
      expect([E.easeInOut(1, 0, 8, 4), E.easeInOut(2, 0, 8, 4), E.easeInOut(3, 0, 8, 4)]).toEqual([1, 4, 7]);
    }
  });
});

describe('Tween', () => {
  it('by frames: one step per frame, the end value on the last, and the finish one frame later', () => {
    const s = new Sprite();
    const t = new Tween(s, 'x', null, 0, 30, 3);
    const log: string[] = [];
    t.addEventListener(TweenEvent.MOTION_FINISH, () => log.push(`finish ${s.x}`));
    expect(s.x).toBe(0);
    frames(1);
    expect(s.x).toBe(10);
    frames(2);
    expect([s.x, t.isPlaying, log]).toEqual([30, true, []]);
    frames(1);
    expect([t.isPlaying, log]).toEqual([false, ['finish 30']]);
    frames(3);
    expect(log).toHaveLength(1); // stopped
  });

  it('by seconds: follows the game clock and ends exactly on the end value', () => {
    const s = new Sprite();
    const t = new Tween(s, 'alpha', Regular.easeIn, 0, 1, 1, true);
    ticks(30);
    frames(1);
    expect(s.alpha).toBeCloseTo(0.25, 2); // half the time, eased in
    ticks(40);
    frames(1);
    expect([s.alpha, t.isPlaying]).toEqual([1, false]);
  });

  it('a tween with no property is a timer: it moves nothing and still finishes', () => {
    const t = new Tween(null, '', null, 0, 0, 2);
    let done = 0;
    t.addEventListener(TweenEvent.MOTION_FINISH, () => done++);
    frames(3);
    expect(done).toBe(1);
  });

  it('continueTo starts again from where it is; looping wraps round', () => {
    const s = new Sprite();
    const t = new Tween(s, 'x', null, 0, 10, 2);
    frames(1);
    t.continueTo(50, 4);
    expect([t.begin, t.finish, t.duration]).toEqual([5, 50, 4]);
    t.looping = true;
    frames(5); // past the end: wraps to time 1
    expect(t.time).toBe(1);
    t.stop();
  });

  it('a duration of 0 or less never ends', () => {
    const t = new Tween(new Sprite(), 'x', null, 0, 10, 0);
    expect(t.duration).toBe(Infinity);
    t.stop();
  });
});

describe('DelayedTween', () => {
  it('waits its delay (seconds × 1000 ms of game time) before it starts', () => {
    const s = new Sprite();
    s.x = 7;
    const t = new DelayedTween(s, 'x', Regular.easeIn, 0, 100, 0.5, true, 0.25);
    expect(t.isPlaying).toBe(false);
    ticks(10);
    expect(t.isPlaying).toBe(false);
    ticks(6); // 16 ticks: past 250 ms
    expect([t.isPlaying, s.x]).toEqual([true, 0]);
    t.stop();
  });

  it('stopped during its wait, it never starts', () => {
    const t = new DelayedTween(new Sprite(), 'x', Regular.easeIn, 0, 100, 0.5, true, 0.25);
    t.stop();
    ticks(60);
    expect(t.isPlaying).toBe(false);
  });
});

describe('MouseScrollDispatcher (as InputManager makes it: 100 ms repeat, 200 ms between wheel events)', () => {
  function setup() {
    const target = new Sprite();
    const d = new MouseScrollDispatcher(target, 100, 1000, false, 200);
    const got: string[] = [];
    d.addEventListener(MouseScrollDispatcher.SCROLL_UP, () => got.push('up'));
    d.addEventListener(MouseScrollDispatcher.SCROLL_DOWN, () => got.push('down'));
    ticks(31); // it listens from 500 ms
    const wheel = (delta: number) =>
      target.dispatchEvent(
        new MouseEvent(MouseEvent.MOUSE_WHEEL, true, false, 0, 0, null, false, false, false, false, delta),
      );
    return { got, wheel };
  }

  it('a change of direction is told at once; wheel events within 200 ms of the last taken are ignored', () => {
    const { got, wheel } = setup();
    wheel(3);
    wheel(-3); // 0 ms later: ignored
    expect(got).toEqual(['up']);
    ticks(13);
    wheel(-3);
    expect(got).toEqual(['up', 'down']);
  });

  it('the same direction again is told by the repeat timer, a little later', () => {
    const { got, wheel } = setup();
    wheel(-3);
    ticks(13);
    wheel(-3);
    expect(got).toEqual(['down']);
    ticks(7); // the timer's first tick, 100 ms on
    expect(got).toEqual(['down', 'down']);
    ticks(30);
    expect(got).toHaveLength(2); // no repeating: the timer stops
  });
});
