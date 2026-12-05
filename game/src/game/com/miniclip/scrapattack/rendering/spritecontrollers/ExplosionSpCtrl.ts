// com.miniclip.scrapattack.rendering.spritecontrollers.ExplosionSpCtrl
import { as } from '../../../../../../flash/as3';
import type { DisplayObjectContainer } from '../../../../../../flash/display/DisplayObjectContainer';
import type { Sprite } from '../../../../../../flash/display/Sprite';
import { Point } from '../../../../../../flash/geom/Point';
import type { Actor } from '../../../box2dgame/actors/Actor';
import { ActorSpriteCtrl } from '../../../box2dgame/rendering/ActorSpriteCtrl';
import type { Renderer } from '../../../box2dgame/rendering/Renderer';
import { Explosion } from '../../actors/Explosion';
import { ExplosionEmitter } from '../../particles/ExplosionEmitter';
import { ScrapAttackRenderer } from '../ScrapAttackRenderer';

export class ExplosionSpCtrl extends ActorSpriteCtrl {
  constructor(
    param1: Renderer | null,
    param2: DisplayObjectContainer | null,
    param3: number,
    param4: Actor | null = null,
    param5: Sprite | null = null,
  ) {
    super(param1, param2, param3, param4, param5);
    this.onCreated();
  }

  protected onCreated(): void {
    const _loc1_ = as(this.actor, Explosion)!;
    const _loc2_ = new ExplosionEmitter(this._container!);
    _loc2_.x = this.dspObj!.x;
    _loc2_.y = this.dspObj!.y;
    _loc2_.setStrength(_loc1_.radius);
    const _loc3_ = new Point(-_loc1_.linearVelocity.x, -_loc1_.linearVelocity.y);
    _loc2_.setVelocity(_loc3_);
    as(this.renderer, ScrapAttackRenderer)!.effectsManager.emitterManager.addEmitter(_loc2_);
  }
}
