import { beforeEach, describe, expect, it } from 'vitest';
import { TimerEvent } from '../../../src/flash/events/TimerEvent';
import { Timer } from '../../../src/flash/utils/Timer';
import { clearTimeout, dateNow, getTimer, setTimeout } from '../../../src/flash/utils/timing';
import { clock } from '../../../src/runtime/clock';

function ticks(n: number): void {
  for (let i = 0; i < n; i++) clock.advance();
}

beforeEach(() => clock.reset());

describe('getTimer', () => {
  it('counts whole milliseconds of game time, 1000/60 per tick', () => {
    expect(getTimer()).toBe(0);
    ticks(1);
    expect(getTimer()).toBe(16);
    ticks(59);
    expect(getTimer()).toBe(1000);
  });
});

describe('dateNow (the port of new Date().getTime())', () => {
  it('moves with the game clock, from about the wall time', () => {
    const start = dateNow();
    expect(Math.abs(start - Date.now())).toBeLessThan(60_000);
    ticks(60);
    expect(dateNow() - start).toBe(1000);
  });
});

describe('Timer', () => {
  it('fires on the first tick at or after each multiple of its delay, keeping the average', () => {
    const t = new Timer(125);
    const at: number[] = [];
    t.addEventListener(TimerEvent.TIMER, () => at.push(clock.ticks));
    t.start();
    ticks(60);
    // 125 ms → tick 7.5 → 8; 250 → 15; 375 → 22.5 → 23; 500 → 30; ...
    expect(at).toEqual([8, 15, 23, 30, 38, 45, 53, 60]);
    expect(t.currentCount).toBe(8);
  });

  it('fires at most once per tick', () => {
    const t = new Timer(5);
    let n = 0;
    t.addEventListener(TimerEvent.TIMER, () => n++);
    t.start();
    ticks(10);
    expect(n).toBe(10);
  });

  it('sends timerComplete after the last repetition and stops', () => {
    const t = new Timer(100, 3);
    const log: string[] = [];
    t.addEventListener(TimerEvent.TIMER, () => log.push(`timer ${t.currentCount}`));
    t.addEventListener(TimerEvent.TIMER_COMPLETE, () => log.push('complete'));
    t.start();
    ticks(60);
    expect(log).toEqual(['timer 1', 'timer 2', 'timer 3', 'complete']);
    expect(t.running).toBe(false);
  });

  it('runs the remaining repetitions after stop and start, and none after reset', () => {
    const t = new Timer(100, 3);
    t.start();
    ticks(7); // 116 ms: one repetition
    t.stop();
    ticks(60);
    expect(t.currentCount).toBe(1);
    t.start();
    ticks(60);
    expect(t.currentCount).toBe(3);
    t.reset();
    expect([t.currentCount, t.running]).toEqual([0, false]);
  });

  it('a listener can stop its own timer', () => {
    const t = new Timer(16);
    t.addEventListener(TimerEvent.TIMER, () => t.stop());
    t.start();
    ticks(10);
    expect(t.currentCount).toBe(1);
  });

  it('refuses a negative delay', () => {
    expect(() => new Timer(-1)).toThrow(RangeError);
  });
});

describe('setTimeout', () => {
  it('runs once after the delay, with its arguments, in order of due time', () => {
    const log: string[] = [];
    setTimeout((s: string) => log.push(s), 50, 'b');
    setTimeout((s: string) => log.push(s), 20, 'a');
    setTimeout((s: string) => log.push(s), 50, 'c');
    ticks(1); // 16.7 ms
    expect(log).toEqual([]);
    ticks(1); // 33.3 ms
    expect(log).toEqual(['a']);
    ticks(1); // 50 ms
    expect(log).toEqual(['a', 'b', 'c']);
  });

  it('a delay of 0 runs on the next tick; clearTimeout cancels', () => {
    let ran = 0;
    setTimeout(() => ran++, 0);
    const id = setTimeout(() => ran++, 0);
    clearTimeout(id);
    expect(ran).toBe(0);
    ticks(1);
    expect(ran).toBe(1);
    expect(clock.waitingCount).toBe(0);
  });
});
