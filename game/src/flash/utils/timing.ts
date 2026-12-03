// flash.utils.getTimer, setTimeout, clearTimeout, and the game's `new Date().getTime()`, on the game clock (DV2).
import { clock } from '../../runtime/clock';

/** Integer milliseconds of game time since the game started. */
export function getTimer(): number {
  return Math.floor(clock.ms);
}

/** Wall-clock time when the page started, ms since 1970: the base of dateNow. */
const EPOCH = Date.now();

/**
 * What the port writes for the game's `new Date().getTime()` (Emitter, EffectsManager use it to measure time
 * between frames): the start time of the page plus game time, so those measurements follow the game clock.
 */
export function dateNow(): number {
  return EPOCH + Math.floor(clock.ms);
}

const timeouts = new Map<number, ReturnType<typeof clock.schedule>>();
let nextId = 1;

/** Runs `fn(...args)` once, `delay` ms of game time from now (at the earliest on the next tick). Returns its id. */
export function setTimeout(fn: (...args: never[]) => void, delay: number, ...args: unknown[]): number {
  const id = nextId++;
  const item = clock.schedule({
    due: clock.ms + Math.max(0, Number(delay) || 0),
    run: () => {
      timeouts.delete(id);
      (fn as (...a: unknown[]) => void)(...args);
    },
  });
  timeouts.set(id, item);
  return id;
}

export function clearTimeout(id: number): void {
  const item = timeouts.get(id);
  if (!item) return;
  clock.cancel(item);
  timeouts.delete(id);
}
