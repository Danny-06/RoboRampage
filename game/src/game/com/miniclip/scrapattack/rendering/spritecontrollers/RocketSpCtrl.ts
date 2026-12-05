// com.miniclip.scrapattack.rendering.spritecontrollers.RocketSpCtrl
//
// Trap 20: SpriteController's constructor calls addToRenderer, which makes `_rocketSmokeEmitter`, so the field has
// no initialiser. ScrapAttackRenderer is imported for its type only (it imports this class, which extends
// ProjectileSpCtrl while the modules load: import cycle rule), so `renderer as ScrapAttackRenderer` is an
// unchecked cast; only ScrapAttackRenderer makes rocket sprite controllers.
import { as } from '../../../../../../flash/as3';
import type { DisplayObjectContainer } from '../../../../../../flash/display/DisplayObjectContainer';
import type { Sprite } from '../../../../../../flash/display/Sprite';
import type { Actor } from '../../../box2dgame/actors/Actor';
import type { Renderer } from '../../../box2dgame/rendering/Renderer';
import { Rocket } from '../../gadgets/Rocket';
import { RocketSmokeEmitter } from '../../particles/RocketSmokeEmitter';
import type { ScrapAttackRenderer } from '../ScrapAttackRenderer';
import { ProjectileSpCtrl } from './ProjectileSpCtrl';

export class RocketSpCtrl extends ProjectileSpCtrl {
  private _rocketSmokeEmitter!: RocketSmokeEmitter | null;

  constructor(
    param1: Renderer | null,
    param2: DisplayObjectContainer | null,
    param3: number,
    param4: Actor | null = null,
    param5: Sprite | null = null,
  ) {
    super(param1, param2, param3, param4, param5);
  }

  protected override setChachingProperties(): void {
    this._useBitmapCache = false;
  }

  override update(): void {
    super.update();
    const _loc1_ = as(this.actor, Rocket)!;
    const _loc2_ = _loc1_.linearVelocity.clone();
    _loc2_.normalize(1);
    this._rocketSmokeEmitter!.x = this.dspObj!.x - _loc2_.x * 25;
    this._rocketSmokeEmitter!.y = this.dspObj!.y - _loc2_.y * 25;
  }

  protected override removeFromRenderer(): void {
    super.removeFromRenderer();
    (this.renderer as ScrapAttackRenderer).effectsManager.emitterManager.removeEmitter(
      this._rocketSmokeEmitter!,
    );
  }

  protected override addToRenderer(): void {
    this._rocketSmokeEmitter = new RocketSmokeEmitter(this._container!);
    (this.renderer as ScrapAttackRenderer).effectsManager.emitterManager.addEmitter(this._rocketSmokeEmitter);
    super.addToRenderer();
  }
}
