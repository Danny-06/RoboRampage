// com.miniclip.scrapattack.rendering.spritecontrollers.BulletSpCtrl
import { as } from '../../../../../../flash/as3';
import type { DisplayObjectContainer } from '../../../../../../flash/display/DisplayObjectContainer';
import type { Sprite } from '../../../../../../flash/display/Sprite';
import { Point } from '../../../../../../flash/geom/Point';
import type { Actor } from '../../../box2dgame/actors/Actor';
import { Projectile } from '../../../box2dgame/actors/Projectile';
import type { Renderer } from '../../../box2dgame/rendering/Renderer';
import type { ContactNotification } from '../../../box2dgame/types/ContactNotification';
import { CageActor } from '../../actors/CageActor';
import { RicochetEmitter } from '../../particles/RicochetEmitter';
import { ScrapAttackRenderer } from '../ScrapAttackRenderer';
import { ProjectileSpCtrl } from './ProjectileSpCtrl';

export class BulletSpCtrl extends ProjectileSpCtrl {
  constructor(
    param1: Renderer | null,
    param2: DisplayObjectContainer | null,
    param3: number,
    param4: Actor | null = null,
    param5: Sprite | null = null,
  ) {
    super(param1, param2, param3, param4, param5);
  }

  protected override onCollision(param1: ContactNotification): void {
    let _loc2_: Projectile | null = null;
    let _loc3_: RicochetEmitter | null = null;
    let _loc4_: Point | null = null;
    if (this.actor!.symbolID != '') {
      _loc2_ = as(this.actor, Projectile);
      if (_loc2_!.damageInflicted == 0 && !(param1.actorB instanceof CageActor)) {
        _loc3_ = new RicochetEmitter(this._container!);
        _loc3_.x = this.dspObj!.x;
        _loc3_.y = this.dspObj!.y;
        _loc4_ = new Point(-this.actor!.linearVelocity.x, -this.actor!.linearVelocity.y);
        _loc3_.setVelocity(_loc4_);
        as(this.renderer, ScrapAttackRenderer)!.effectsManager.emitterManager.addEmitter(_loc3_);
      }
    }
  }
}
