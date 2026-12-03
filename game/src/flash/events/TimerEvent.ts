// flash.events.TimerEvent
import { Event } from './Event';

export class TimerEvent extends Event {
  static readonly TIMER = 'timer';
  static readonly TIMER_COMPLETE = 'timerComplete';
  /** Asks Flash to redraw before the next frame. The port draws once per tick, so this does nothing. */
  updateAfterEvent(): void {}
  override clone(): Event {
    return new TimerEvent(this.type, this.bubbles, this.cancelable);
  }
}
