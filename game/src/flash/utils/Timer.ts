// flash.utils.Timer on the game clock (DV2).
//
// Each repetition is due `delay` ms after the previous one was due, so a 125 ms timer at 60 ticks per second fires
// on the first tick at or after 125, 250, 375 ms... and keeps an average of 125 ms. It fires at most once per tick
// ("Timer frequency is limited to 60 frames per second"). stop() then start() runs the remaining repetitions,
// counting the delay from the new start. Changing the delay of a running timer restarts the current repetition.
import { clock, type Scheduled } from '../../runtime/clock';
import { EventDispatcher } from '../events/EventDispatcher';
import { TimerEvent } from '../events/TimerEvent';

export class Timer extends EventDispatcher {
  private _delay: number;
  repeatCount: number;
  private _currentCount = 0;
  private _item: Scheduled | null = null;

  constructor(delay: number, repeatCount = 0) {
    super();
    Timer.check(delay);
    this._delay = delay;
    this.repeatCount = repeatCount;
  }

  private static check(delay: number): void {
    if (!(delay >= 0) || !Number.isFinite(delay))
      throw new RangeError(`Timer delay ${delay} is out of range`);
  }

  get delay(): number {
    return this._delay;
  }
  set delay(v: number) {
    Timer.check(v);
    this._delay = v;
    if (this.running) this.schedule(clock.ms + v);
  }
  get currentCount(): number {
    return this._currentCount;
  }
  get running(): boolean {
    return this._item !== null && clock.isScheduled(this._item);
  }

  start(): void {
    if (this.running) return;
    this.schedule(clock.ms + this._delay);
  }

  stop(): void {
    if (this._item) clock.cancel(this._item);
    this._item = null;
  }

  reset(): void {
    this.stop();
    this._currentCount = 0;
  }

  private schedule(due: number): void {
    if (this._item) clock.reschedule(this._item, due);
    else this._item = clock.schedule({ due, run: this.fire });
  }

  private readonly fire = (): void => {
    const item = this._item;
    if (!item) return;
    this._currentCount++;
    const last = this.repeatCount > 0 && this._currentCount >= this.repeatCount;
    // Schedule the next repetition before the listeners run, so a listener's stop() or reset() wins.
    if (!last) clock.reschedule(item, item.due + this._delay);
    else this._item = null;
    this.dispatchEvent(new TimerEvent(TimerEvent.TIMER));
    if (last) this.dispatchEvent(new TimerEvent(TimerEvent.TIMER_COMPLETE));
  };
}
