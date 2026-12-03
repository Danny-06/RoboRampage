// The game clock (PLAN.md 4.3, docs/deviations.md DV2): fixed ticks of 1/60 s. getTimer, Timer and setTimeout read
// it, so pausing, a hidden tab and tests are predictable.
//
// The scheduler holds everything that waits on the clock (Timer, setTimeout). Once per tick, before the frame
// (docs/architecture.md, "Flash's frame sequence"), it runs what is due, in order of due time, each at most once.
import { reportError } from './errors';

export const TICKS_PER_SECOND = 60;
export const MS_PER_TICK = 1000 / TICKS_PER_SECOND;

export interface Scheduled {
  /** Game time in ms at which it is due. */
  due: number;
  /** Order of scheduling, for equal due times. */
  seq: number;
  run(): void;
}

class GameClock {
  /** Ticks since the game started. */
  ticks = 0;
  private seq = 0;
  private readonly waiting = new Set<Scheduled>();

  /** Game time in ms (not rounded). */
  get ms(): number {
    return this.ticks * MS_PER_TICK;
  }

  schedule(item: Omit<Scheduled, 'seq'>): Scheduled {
    const s = item as Scheduled;
    s.seq = this.seq++;
    this.waiting.add(s);
    return s;
  }

  /** Moves an item to a new due time, as if newly scheduled. */
  reschedule(s: Scheduled, due: number): void {
    s.due = due;
    s.seq = this.seq++;
    this.waiting.add(s);
  }

  cancel(s: Scheduled): void {
    this.waiting.delete(s);
  }

  isScheduled(s: Scheduled): boolean {
    return this.waiting.has(s);
  }

  /** Advances one tick and runs what has come due. Called by the game loop, and by tests. */
  advance(): void {
    this.ticks++;
    const now = this.ms;
    const due = [...this.waiting]
      .filter((s) => s.due <= now + 1e-9)
      .sort((a, b) => a.due - b.due || a.seq - b.seq);
    for (const s of due) {
      if (!this.waiting.has(s)) continue; // cancelled by an earlier one
      this.waiting.delete(s);
      try {
        s.run();
      } catch (err) {
        reportError(err, 'timer');
      }
    }
  }

  /** Tests: back to tick 0 with nothing waiting. */
  reset(): void {
    this.ticks = 0;
    this.seq = 0;
    this.waiting.clear();
  }

  get waitingCount(): number {
    return this.waiting.size;
  }
}

export const clock = new GameClock();
