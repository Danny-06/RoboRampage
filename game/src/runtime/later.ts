// Events that browser callbacks produce (a sound ending, a file loaded) are queued here and delivered at the start
// of the next tick, with the input events (step 1 of the frame sequence, docs/architecture.md), so game code
// never runs from inside a browser callback.
import { reportError } from './errors';

const due: { fn: () => void; where: string }[] = [];

export function queueForTick(fn: () => void, where: string): void {
  due.push({ fn, where });
}

/** Delivers everything queued so far, in order. Events queued while delivering wait for the next tick. */
export function deliverQueued(): void {
  for (const { fn, where } of due.splice(0)) {
    try {
      fn();
    } catch (e) {
      reportError(e, where);
    }
  }
}

export function queuedCount(): number {
  return due.length;
}
