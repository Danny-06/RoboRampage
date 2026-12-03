// flash.events.ErrorEvent (and its base, TextEvent, folded in: the game only reads `text`).
import { Event } from './Event';

export class ErrorEvent extends Event {
  static readonly ERROR = 'error';
  text: string;
  readonly errorID: number;
  constructor(type: string, bubbles = false, cancelable = false, text = '', id = 0) {
    super(type, bubbles, cancelable);
    this.text = text;
    this.errorID = id;
  }
  override clone(): Event {
    return new ErrorEvent(this.type, this.bubbles, this.cancelable, this.text, this.errorID);
  }
}
