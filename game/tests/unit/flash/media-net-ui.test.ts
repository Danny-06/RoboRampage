// Sound windows, saved data, key codes, tweens and the class registry.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Event } from '../../../src/flash/events/Event';
import { broadcast } from '../../../src/flash/events/EventDispatcher';
import { SharedObject } from '../../../src/flash/net/SharedObject';
import { ApplicationDomain } from '../../../src/flash/system/ApplicationDomain';
import { getDefinitionByName } from '../../../src/flash/utils/getDefinitionByName';
import { Tween } from '../../../src/fl/transitions/Tween';
import { TweenEvent } from '../../../src/fl/transitions/TweenEvent';
import { Regular } from '../../../src/fl/transitions/easing/Regular';
import { Quadratic } from '../../../src/fl/motion/easing/Quadratic';
import { copyWindow, flashWindow } from '../../../src/runtime/audio/audio';
import { flashCharCode, flashKeyCode } from '../../../src/runtime/input';
import { registerClass } from '../../../src/runtime/registry';
import { clearReportedErrors, reportedErrors } from '../../../src/runtime/errors';

describe('sound window (docs/asset-pipeline.md, Sounds)', () => {
  const ch = { seek: 1670, samples: 10000, total: 12000 };
  it('takes samples from seek when the decoder returns every sample', () => {
    expect(flashWindow(12000, ch)).toEqual({ from: 1670, lead: 0 });
  });
  it('shifts by the LAME header start when the decoder applied it, padding with silence', () => {
    const g = { seek: 0, samples: 5000, total: 5000, gapless: [576, 1000] as [number, number] };
    expect(flashWindow(5000 - 576 - 1000, g)).toEqual({ from: 0, lead: 576 });
    const out = copyWindow(new Float32Array(3424).fill(1), 5000, { from: 0, lead: 576 });
    expect(out[575]).toBe(0);
    expect(out[576]).toBe(1);
    expect(out[576 + 3423]).toBe(1);
    expect(out[576 + 3424]).toBe(0);
  });
  it('rejects any other length', () => {
    expect(flashWindow(11999, ch)).toBeNull();
  });
  it('copies exactly the window', () => {
    const d = Float32Array.from({ length: 10 }, (_, i) => i);
    expect(Array.from(copyWindow(d, 4, { from: 3, lead: 0 }))).toEqual([3, 4, 5, 6]);
    expect(Array.from(copyWindow(d, 4, { from: 8, lead: 0 }))).toEqual([8, 9, 0, 0]);
  });
});

describe('SharedObject', () => {
  let store: Map<string, string>;
  beforeEach(() => {
    store = new Map();
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };
    SharedObject._resetForTests();
  });
  afterEach(() => {
    delete (globalThis as { localStorage?: unknown }).localStorage;
    SharedObject._resetForTests();
  });

  it('returns the same object for a name, and keeps names that differ in case apart', () => {
    const a = SharedObject.getLocal('RoboRampage');
    expect(SharedObject.getLocal('RoboRampage')).toBe(a);
    const b = SharedObject.getLocal('roboRampage');
    a.data.playCount = 2;
    b.data.playerHighscore = 373.92;
    a.flush();
    b.flush();
    expect(store.size).toBe(2);
    SharedObject._resetForTests();
    expect(SharedObject.getLocal('RoboRampage').data).toEqual({ playCount: 2 });
    expect(SharedObject.getLocal('roboRampage').data).toEqual({ playerHighscore: 373.92 });
  });

  it('writes nothing until flushed; a missing value reads undefined', () => {
    const so = SharedObject.getLocal('x');
    expect(so.data.playCount).toBeUndefined();
    so.data.playCount = 1;
    expect(store.size).toBe(0);
    expect(so.flush()).toBe('flushed');
    expect(store.size).toBe(1);
  });

  it('starts empty, with an error reported, when the stored data is not readable', () => {
    clearReportedErrors();
    store.set('flash-so::bad', '{not json');
    expect(SharedObject.getLocal('bad').data).toEqual({});
    expect(reportedErrors().length).toBe(1);
  });
});

describe('key codes', () => {
  it("uses the browser's legacy keyCode, which equals Flash's for the game's keys", () => {
    expect(flashKeyCode({ keyCode: 80, code: 'KeyP' })).toBe(80);
  });
  it('falls back to the physical key', () => {
    expect(flashKeyCode({ keyCode: 0, code: 'KeyP' })).toBe(80);
    expect(flashKeyCode({ keyCode: 0, code: 'Digit3' })).toBe(51);
    expect(flashKeyCode({ keyCode: 0, code: 'ArrowLeft' })).toBe(37);
    expect(flashKeyCode({ keyCode: 0, code: 'Space' })).toBe(32);
  });
  it('charCode is the character typed', () => {
    expect(flashCharCode({ key: 'p' })).toBe(112);
    expect(flashCharCode({ key: 'Shift' })).toBe(0);
    expect(flashCharCode({ key: 'Enter' })).toBe(13);
  });
});

describe('Tween (ported from the SWF)', () => {
  const frame = () => broadcast(Event.ENTER_FRAME);

  it('moves a property each enterFrame and finishes at the end value', () => {
    const o = { alpha: 0 };
    const seen: string[] = [];
    const t = new Tween(o, 'alpha', null, 0, 1, 4);
    t.addEventListener(TweenEvent.MOTION_FINISH, () => seen.push('finish'));
    expect(o.alpha).toBe(0);
    frame();
    expect(o.alpha).toBe(0.25);
    frame();
    frame();
    frame();
    expect(o.alpha).toBe(1);
    expect(t.isPlaying).toBe(true);
    frame(); // time 5 > duration 4: stops, frame-based tweens keep the last position
    expect(seen).toEqual(['finish']);
    expect(t.isPlaying).toBe(false);
    frame();
    expect(o.alpha).toBe(1);
  });

  it('easing functions match their formulas', () => {
    expect(Regular.easeOut(0.5, 0, 1, 1)).toBe(0.75);
    expect(Regular.easeIn(0.5, 0, 1, 1)).toBe(0.25);
    expect(Quadratic.easeInOut(0.25, 0, 1, 1)).toBe(0.125);
    expect(Quadratic.easeInOut(0.75, 0, 1, 1)).toBe(0.875);
  });

  it('a duration of 0 or less never ends', () => {
    const t = new Tween({ v: 0 }, 'v', null, 0, 1, 0);
    expect(t.duration).toBe(Infinity);
    t.stop();
  });

  it('fforward jumps to the end value; the tween stops at the next frame (time = duration is not past it)', () => {
    const o = { v: 0 };
    const t = new Tween(o, 'v', Regular.easeOut, 10, 20, 30);
    t.fforward();
    expect(o.v).toBe(20);
    expect(t.isPlaying).toBe(true);
    frame();
    expect(t.isPlaying).toBe(false);
    expect(o.v).toBe(20);
  });
});

describe('class registry', () => {
  it('finds registered classes by their ActionScript name', () => {
    class Thing {}
    registerClass('test.Thing', Thing);
    expect(getDefinitionByName('test.Thing')).toBe(Thing);
    expect(ApplicationDomain.currentDomain.hasDefinition('test.Thing')).toBe(true);
    expect(() => getDefinitionByName('test.Nothing')).toThrow('Error #1065');
    expect(() => registerClass('test.Thing', class {})).toThrow();
  });
});
