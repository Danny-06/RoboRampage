// com.miniclip.box2dgame.rendering.SpriteController
//
// Trap 20: the constructor calls setDisplayObject and addToRenderer → update, which subclasses override and which
// read the subclasses' fields; those are set in preSuper (docs/port-conventions.md). This is the family's root.
import { AS3Object, asClass, type Class } from '../../../../../flash/as3';
import type { DisplayObject } from '../../../../../flash/display/DisplayObject';
import type { DisplayObjectContainer } from '../../../../../flash/display/DisplayObjectContainer';
import { Sprite } from '../../../../../flash/display/Sprite';
import { getDefinitionByName } from '../../../../../flash/utils/getDefinitionByName';
import type { Renderer } from './Renderer';

/**
 * Passed as the renderer by a subclass constructor that, in the original, returns without calling super(...)
 * (ActorSpriteCtrl without an actor): ActionScript then never runs this constructor's body.
 */
export const SKIP_BASE_CONSTRUCTOR = Symbol('skip base constructor');

export class SpriteController extends AS3Object {
  protected _renderer!: Renderer | null;

  protected _container!: DisplayObjectContainer | null;

  private _dspObj!: DisplayObject | null;

  constructor(
    param1: Renderer | null | typeof SKIP_BASE_CONSTRUCTOR,
    param2: DisplayObjectContainer | null,
    param3: DisplayObject | null = null,
  ) {
    super();
    if (this._renderer === undefined) this._renderer = null;
    if (this._container === undefined) this._container = null;
    if (this._dspObj === undefined) this._dspObj = null;
    if (param1 === SKIP_BASE_CONSTRUCTOR) return;
    if (!param1) {
      // eslint-disable-next-line @typescript-eslint/only-throw-error -- the original throws a String
      throw 'ActorSpriteCtrl constructor. You must provide a valid Renderer instance.';
    }
    this._renderer = param1;
    this._container = param2;
    if (param3) {
      this.setDisplayObject(param3);
    }
    this.addToRenderer();
  }

  update(): void {}

  destroy(): void {
    this.removeFromRenderer();
    this._renderer = null;
    this._container = null;
  }

  protected getSymbolClass(param1: string | null): Class {
    let definition: Class | null = null;
    const symbolID = param1;
    try {
      definition = asClass(getDefinitionByName('assets.' + symbolID));
    } catch {
      definition = Sprite;
    }
    return definition!;
  }

  protected addToRenderer(): void {
    this._container!.addChild(this._dspObj!);
    this.update();
  }

  protected removeFromRenderer(): void {
    if (this._container) {
      if (this._container.contains(this._dspObj)) {
        this._container.removeChild(this._dspObj!);
      }
    }
  }

  protected getSymbolInstance(param1: string | null): Sprite {
    const _loc2_ = this.getSymbolClass(param1);
    // The original returns `new _loc2_()` as Sprite (an implicit coercion: TypeError if it is not one).
    const o = new _loc2_();
    if (!(o instanceof Sprite))
      throw new TypeError(`Type Coercion failed: cannot convert ${String(o)} to Sprite.`);
    return o;
  }

  protected setDisplayObject(param1: DisplayObject | null): void {
    this._dspObj = param1;
  }

  protected get dspObj(): DisplayObject | null {
    return this._dspObj;
  }

  protected get renderer(): Renderer | null {
    return this._renderer;
  }
}
