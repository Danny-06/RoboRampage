// flash.events.ProgressEvent
import { Event } from './Event';

export class ProgressEvent extends Event {
  static readonly PROGRESS = 'progress';
  bytesLoaded: number;
  bytesTotal: number;
  constructor(type: string, bubbles = false, cancelable = false, bytesLoaded = 0, bytesTotal = 0) {
    super(type, bubbles, cancelable);
    this.bytesLoaded = bytesLoaded;
    this.bytesTotal = bytesTotal;
  }
  override clone(): Event {
    return new ProgressEvent(this.type, this.bubbles, this.cancelable, this.bytesLoaded, this.bytesTotal);
  }
}
