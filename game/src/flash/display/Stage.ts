// flash.display.Stage: the top of the display list. The runtime (runtime/player.ts) creates the one stage, renders
// its view, and hands it the pointer and keys.
//
// Mouse: the target is the topmost interactive object under the pointer whose ancestors let mouse events through
// (mouseChildren). Hit tests use the bounds of each shape's drawing (textured quads, graphics, text boxes), not the
// pixels: rasterised art is hit where its rectangle is. mouseDown and mouseUp go to the object under the pointer;
// click follows when both went to the same object. mouseWheel goes to the object under the pointer. Keyboard
// events go to the focus, or the stage, and bubble.
import { Container } from 'pixi.js';
import { KeyboardEvent } from '../events/KeyboardEvent';
import { MouseEvent } from '../events/MouseEvent';
import { Point } from '../geom/Point';
import type { DisplayObject } from './DisplayObject';
import { DisplayObjectContainer } from './DisplayObjectContainer';
import { InteractiveObject } from './InteractiveObject';
import { LoaderInfo } from './LoaderInfo';
import { SimpleButton } from './SimpleButton';
import { Sprite } from './Sprite';

export class Stage extends DisplayObjectContainer {
  readonly stageWidth: number;
  readonly stageHeight: number;
  scaleMode = 'showAll';
  quality = 'high';
  align = '';
  frameRate = 60;
  focus: InteractiveObject | null = null;
  /** The game's own SWF: Main reads its (empty) parameters. */
  readonly loaderInfo = new LoaderInfo();
  /** @internal */
  _mouseX = 0;
  /** @internal */
  _mouseY = 0;
  private _pressed: InteractiveObject | null = null;
  private _buttonDown = false;
  private _overButton: SimpleButton | null = null;
  /** The CSS cursor the stage wants (a hand over buttons). @internal */
  _cursor = 'default';

  constructor(width: number, height: number) {
    super(new Container());
    this.stageWidth = width;
    this.stageHeight = height;
    this._stageRef = this;
    this.name = 'stage';
  }

  // --- pointer --------------------------------------------------------------------------------------------------

  /** The topmost interactive object under a stage point, or the stage. @internal */
  _hitTarget(x: number, y: number): InteractiveObject {
    const t = findTarget(this, new Point(x, y));
    return t instanceof InteractiveObject ? t : this;
  }

  /** @internal */
  _pointerMove(x: number, y: number): void {
    this._mouseX = x;
    this._mouseY = y;
    const target = this._hitTarget(x, y);
    this._updatePointer(target);
    this._send(target, MouseEvent.MOUSE_MOVE);
  }

  /** @internal */
  _pointerDown(x: number, y: number): void {
    this._mouseX = x;
    this._mouseY = y;
    this._buttonDown = true;
    const target = this._hitTarget(x, y);
    this._pressed = target;
    this._updatePointer(target);
    this._send(target, MouseEvent.MOUSE_DOWN);
  }

  /** @internal */
  _pointerUp(x: number, y: number): void {
    this._mouseX = x;
    this._mouseY = y;
    this._buttonDown = false;
    const target = this._hitTarget(x, y);
    this._updatePointer(target);
    this._send(target, MouseEvent.MOUSE_UP);
    if (this._pressed === target) this._send(target, MouseEvent.CLICK);
    this._pressed = null;
  }

  /**
   * A wheel turn: mouseWheel to the object under the pointer, with Flash's delta (lines, positive away from the
   * user). @internal
   */
  _pointerWheel(x: number, y: number, delta: number): void {
    this._mouseX = x;
    this._mouseY = y;
    const target = this._hitTarget(x, y);
    this._updatePointer(target);
    this._send(target, MouseEvent.MOUSE_WHEEL, delta);
  }

  private _send(target: InteractiveObject, type: string, delta = 0): void {
    const local = target.globalToLocal(new Point(this._mouseX, this._mouseY));
    const e = new MouseEvent(
      type,
      true,
      false,
      local.x,
      local.y,
      null,
      false,
      false,
      false,
      this._buttonDown,
      delta,
    );
    e.stageX = this._mouseX;
    e.stageY = this._mouseY;
    target.dispatchEvent(e);
  }

  /** Button states and the hand cursor. */
  private _updatePointer(target: InteractiveObject): void {
    const button = target instanceof SimpleButton ? target : null;
    if (this._overButton && this._overButton !== button) this._overButton._pointer(false, false);
    this._overButton = button;
    button?._pointer(true, this._buttonDown && this._pressed === button);
    let hand = false;
    for (let o: DisplayObject | null = target; o; o = o._parent) {
      if (o instanceof SimpleButton && o.useHandCursor && o.enabled) hand = true;
      if (o instanceof Sprite && o.buttonMode && o.useHandCursor) hand = true;
    }
    this._cursor = hand ? 'pointer' : 'default';
  }

  // --- keys -----------------------------------------------------------------------------------------------------

  /** @internal */
  _key(type: string, keyCode: number, charCode: number, shift: boolean, ctrl: boolean, alt: boolean): void {
    const target = this.focus ?? this;
    target.dispatchEvent(new KeyboardEvent(type, true, false, charCode, keyCode, 0, ctrl, alt, shift));
  }
}

/**
 * Depth-first from the top. Returns the interactive object that gets the event, 'hit' when the point is over the
 * object's drawing but neither it nor anything below takes mouse events (the event then goes to the nearest
 * ancestor that does, as in Flash), or null when the point misses.
 *
 * A child that takes no events itself (mouseEnabled false, or one that is not interactive under a container that
 * is not mouse-enabled) does not stop the search: the children below it are still tried, and only when none takes
 * the event does it go to the container. HUD's full-screen danger overlay (alpha 0, mouseEnabled false) sits over
 * the pause and sound buttons; it took their clicks while the first hit ended the search.
 */
function findTarget(o: DisplayObject, local: Point): InteractiveObject | 'hit' | null {
  if (!o.view.visible || o._clipDepth > 0) return null;
  const enabled = o instanceof InteractiveObject && o.mouseEnabled;
  const self = (): InteractiveObject | 'hit' => (enabled ? o : 'hit');
  if (o instanceof SimpleButton) return o._hit(local) ? self() : null;
  if (o instanceof DisplayObjectContainer) {
    const kids = o._children;
    let passed = false;
    for (let i = kids.length - 1; i >= 0; i--) {
      const c = kids[i];
      const m = c._getMatrix();
      m.invert();
      const t = findTarget(c, m.transformPoint(local));
      if (t === null) continue;
      if (!o.mouseChildren) return self();
      if (t !== 'hit') return t;
      // A shape or bitmap is this container's own hit; a child that takes no events lets the search go on.
      if (enabled && !(c instanceof InteractiveObject)) return o;
      passed = true;
    }
    if (passed) return self();
    return o._hitOwn(local) ? self() : null;
  }
  return o._hit(local) ? self() : null;
}
