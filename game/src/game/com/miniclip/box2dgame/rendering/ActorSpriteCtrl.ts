// com.miniclip.box2dgame.rendering.ActorSpriteCtrl
import { preSuper } from '../../../../../flash/as3';
import type { DisplayObject } from '../../../../../flash/display/DisplayObject';
import type { DisplayObjectContainer } from '../../../../../flash/display/DisplayObjectContainer';
import type { Actor } from '../actors/Actor';
import type { Renderer } from './Renderer';
import { SKIP_BASE_CONSTRUCTOR, SpriteController } from './SpriteController';

export class ActorSpriteCtrl extends SpriteController {
  // Read by update() and the subclasses' setDisplayObject during SpriteController's constructor: set in preSuper.
  protected _gfxInited!: boolean;

  protected _scale!: number;

  protected _useRotation!: boolean;

  private _actor!: Actor | null;

  constructor(
    param1: Renderer | null,
    param2: DisplayObjectContainer | null,
    param3: number,
    param4: Actor | null = null,
    param5: DisplayObject | null = null,
  ) {
    preSuper(new.target, (self) => {
      self._gfxInited = false;
      self._useRotation = true;
      self._actor = null;
      self._scale = param3;
      if (param4) {
        self._actor = param4;
        self.actor = param4;
      }
    });
    if (param4) {
      if (!param5) {
        // The original calls this.getSymbolInstance before super(...); it reads no field, so it is called on the
        // class's prototype here (the most derived override, as `this.` would find).
        param5 = new.target.prototype.getSymbolInstance(param4.symbolID);
      }
      super(param1, param2, param5);
    } else {
      // The original never calls super(...) here, so SpriteController's constructor does not run.
      super(SKIP_BASE_CONSTRUCTOR, null);
    }
  }

  override destroy(): void {
    super.destroy();
  }

  override update(): void {
    if (this._actor) {
      if (this._actor.position) {
        this.dspObj!.x = this._actor.position.x * this._scale;
        this.dspObj!.y = this._actor.position.y * this._scale;
        if (this._useRotation) {
          this.dspObj!.rotation = (this._actor.angle * 180) / Math.PI;
        }
      }
    }
  }

  get actor(): Actor | null {
    return this._actor;
  }

  set actor(param1: Actor | null) {
    this._actor = param1;
  }
}
