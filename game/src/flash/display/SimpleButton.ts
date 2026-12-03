// flash.display.SimpleButton: shows its up, over or down state by where the pointer is; hit-tests with its hit
// state. The stage tells it about the pointer (Stage._updatePointer).
import { Container } from 'pixi.js';
import type { Point } from '../geom/Point';
import type { Rectangle } from '../geom/Rectangle';
import type { DisplayObject } from './DisplayObject';
import { InteractiveObject } from './InteractiveObject';

type State = 'up' | 'over' | 'down';

export class SimpleButton extends InteractiveObject {
  private _up: DisplayObject | null;
  private _over: DisplayObject | null;
  private _down: DisplayObject | null;
  private _hitState: DisplayObject | null;
  private _shown: State = 'up';
  enabled = true;
  useHandCursor = true;
  trackAsMenu = false;

  constructor(
    upState: DisplayObject | null = null,
    overState: DisplayObject | null = null,
    downState: DisplayObject | null = null,
    hitTestState: DisplayObject | null = null,
  ) {
    super(new Container());
    this._up = upState;
    this._over = overState;
    this._down = downState;
    this._hitState = hitTestState;
    this._show('up');
  }

  get upState(): DisplayObject | null {
    return this._up;
  }
  set upState(o: DisplayObject | null) {
    this._up = o;
    this._show(this._shown);
  }
  get overState(): DisplayObject | null {
    return this._over;
  }
  set overState(o: DisplayObject | null) {
    this._over = o;
    this._show(this._shown);
  }
  get downState(): DisplayObject | null {
    return this._down;
  }
  set downState(o: DisplayObject | null) {
    this._down = o;
    this._show(this._shown);
  }
  get hitTestState(): DisplayObject | null {
    return this._hitState;
  }
  set hitTestState(o: DisplayObject | null) {
    this._hitState = o;
  }

  /** The pointer is over the button (over), pressed on it (down), or neither (up). @internal */
  _pointer(over: boolean, pressed: boolean): void {
    if (!this.enabled) return this._show('up');
    this._show(over ? (pressed ? 'down' : 'over') : 'up');
  }

  private _current(): DisplayObject | null {
    return this._shown === 'down' ? this._down : this._shown === 'over' ? this._over : this._up;
  }

  private _show(s: State): void {
    this._shown = s;
    this.view.removeChildren();
    const o = this._current();
    if (o) this.view.addChild(o.view);
  }

  /** @internal */
  override _forEachChild(fn: (c: DisplayObject) => void): void {
    const o = this._current();
    if (o) fn(o);
  }

  /** Hit-tests with the hit state, in the button's coordinates. @internal */
  override _hit(local: Point): boolean {
    if (!this.view.visible || !this._hitState) return false;
    const m = this._hitState._getMatrix();
    m.invert();
    return this._hitState._hit(m.transformPoint(local));
  }

  /** @internal */
  override _ownBounds(): Rectangle | null {
    return null;
  }
}
