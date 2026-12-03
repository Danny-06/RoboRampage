// flash.events.KeyboardEvent. keyCode is Flash's key code (flash/ui/Keyboard and runtime/input map browser keys).
import { Event } from './Event';

export class KeyboardEvent extends Event {
  static readonly KEY_DOWN = 'keyDown';
  static readonly KEY_UP = 'keyUp';
  charCode: number;
  keyCode: number;
  keyLocation: number;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  constructor(
    type: string,
    bubbles = true,
    cancelable = false,
    charCode = 0,
    keyCode = 0,
    keyLocation = 0,
    ctrlKey = false,
    altKey = false,
    shiftKey = false,
  ) {
    super(type, bubbles, cancelable);
    this.charCode = charCode;
    this.keyCode = keyCode;
    this.keyLocation = keyLocation;
    this.ctrlKey = ctrlKey;
    this.altKey = altKey;
    this.shiftKey = shiftKey;
  }
  override clone(): Event {
    return new KeyboardEvent(
      this.type,
      this.bubbles,
      this.cancelable,
      this.charCode,
      this.keyCode,
      this.keyLocation,
      this.ctrlKey,
      this.altKey,
      this.shiftKey,
    );
  }
}
