// com.miniclip.scrapattack.rendering.spritecontrollers.ProjectileSpCtrl
//
// The original calls setChachingProperties (overridden by RocketSpCtrl) before super(...); addToRenderer, which
// SpriteController's constructor calls, reads the flag it sets. So the call is pre-super code (trap 20).
import { as, preSuper } from '../../../../../../flash/as3';
import type { DisplayObjectContainer } from '../../../../../../flash/display/DisplayObjectContainer';
import type { Sprite } from '../../../../../../flash/display/Sprite';
import type { Actor } from '../../../box2dgame/actors/Actor';
import { Projectile } from '../../../box2dgame/actors/Projectile';
import { ActorSpriteCtrl } from '../../../box2dgame/rendering/ActorSpriteCtrl';
import type { Renderer } from '../../../box2dgame/rendering/Renderer';
import type { ContactNotification } from '../../../box2dgame/types/ContactNotification';

export class ProjectileSpCtrl extends ActorSpriteCtrl {
  protected _useBitmapCache!: boolean;

  constructor(
    param1: Renderer | null,
    param2: DisplayObjectContainer | null,
    param3: number,
    param4: Actor | null = null,
    param5: Sprite | null = null,
  ) {
    preSuper(new.target, (self) => {
      self._useBitmapCache = false;
      self.setChachingProperties();
    });
    super(param1, param2, param3, param4, param5);
  }

  protected setChachingProperties(): void {
    this._useBitmapCache = true;
  }

  override update(): void {
    let _loc1_ = NaN;
    super.update();
    const actor = this.actor!;
    if (this._useRotation) {
      _loc1_ = Math.round((Math.atan2(actor.linearVelocity.y, actor.linearVelocity.x) * 180) / Math.PI);
      this.dspObj!.rotation = _loc1_;
    }
    this.dspObj!.visible = actor.active;
    if (this._useBitmapCache) {
      this._useRotation = false;
    }
  }

  protected override removeFromRenderer(): void {
    const _loc1_ = as(this.actor, Projectile)!;
    if (_loc1_.collisionInfo != null) {
      this.onCollision(_loc1_.collisionInfo);
    }
    super.removeFromRenderer();
  }

  protected override addToRenderer(): void {
    super.addToRenderer();
    this.dspObj!.cacheAsBitmap = this._useBitmapCache;
  }

  protected onCollision(_param1: ContactNotification): void {}
}
