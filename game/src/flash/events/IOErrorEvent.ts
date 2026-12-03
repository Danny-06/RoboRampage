// flash.events.IOErrorEvent
import { ErrorEvent } from './ErrorEvent';
import type { Event } from './Event';

export class IOErrorEvent extends ErrorEvent {
  static readonly IO_ERROR = 'ioError';
  override clone(): Event {
    return new IOErrorEvent(this.type, this.bubbles, this.cancelable, this.text, this.errorID);
  }
}
