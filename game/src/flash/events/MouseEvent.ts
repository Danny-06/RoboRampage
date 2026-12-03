// flash.events.MouseEvent. localX/localY are in the target's coordinates; stageX/stageY in the stage's.
import { Event } from './Event';

export class MouseEvent extends Event {
  static readonly CLICK = 'click';
  static readonly MOUSE_DOWN = 'mouseDown';
  static readonly MOUSE_UP = 'mouseUp';
  static readonly MOUSE_MOVE = 'mouseMove';
  static readonly MOUSE_OVER = 'mouseOver';
  static readonly MOUSE_OUT = 'mouseOut';
  static readonly ROLL_OVER = 'rollOver';
  static readonly ROLL_OUT = 'rollOut';
  static readonly MOUSE_WHEEL = 'mouseWheel';

  localX: number;
  localY: number;
  stageX = 0;
  stageY = 0;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  buttonDown: boolean;
  delta: number;

  constructor(
    type: string,
    bubbles = true,
    cancelable = false,
    localX = 0,
    localY = 0,
    _relatedObject: object | null = null,
    ctrlKey = false,
    altKey = false,
    shiftKey = false,
    buttonDown = false,
    delta = 0,
  ) {
    super(type, bubbles, cancelable);
    this.localX = localX;
    this.localY = localY;
    this.ctrlKey = ctrlKey;
    this.altKey = altKey;
    this.shiftKey = shiftKey;
    this.buttonDown = buttonDown;
    this.delta = delta;
  }

  override clone(): Event {
    const e = new MouseEvent(
      this.type,
      this.bubbles,
      this.cancelable,
      this.localX,
      this.localY,
      null,
      this.ctrlKey,
      this.altKey,
      this.shiftKey,
      this.buttonDown,
      this.delta,
    );
    e.stageX = this.stageX;
    e.stageY = this.stageY;
    return e;
  }
}
