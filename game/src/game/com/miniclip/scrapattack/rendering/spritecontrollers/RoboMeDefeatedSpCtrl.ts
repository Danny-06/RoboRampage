// com.miniclip.scrapattack.rendering.spritecontrollers.RoboMeDefeatedSpCtrl
//
// Trap 20: SpriteController's constructor calls setDisplayObject, overridden here to fill the two vectors; they
// have no initialiser and are made in preSuper, which runs first. The avatar parameter is unused, as in the original.
import { as, preSuper } from '../../../../../../flash/as3';
import type { BitmapData } from '../../../../../../flash/display/BitmapData';
import type { DisplayObject } from '../../../../../../flash/display/DisplayObject';
import type { DisplayObjectContainer } from '../../../../../../flash/display/DisplayObjectContainer';
import { Point } from '../../../../../../flash/geom/Point';
import type { Actor } from '../../../box2dgame/actors/Actor';
import type { Renderer } from '../../../box2dgame/rendering/Renderer';
import type { EmitterManager } from '../../particles/core/EmitterManager';
import { SmokeEmitter } from '../../particles/SmokeEmitter';
import { ScrapAttackRenderer } from '../ScrapAttackRenderer';
import { AnimationSpCtrl } from './AnimationSpCtrl';

export class RoboMeDefeatedSpCtrl extends AnimationSpCtrl {
  private _smokeEmitters!: SmokeEmitter[];

  private _smokeEmitterPositions!: Point[];

  constructor(
    param1: Renderer | null,
    param2: DisplayObjectContainer | null,
    param3: number,
    param4: Actor | null = null,
    param5: DisplayObject | null = null,
    _param6: BitmapData | null = null,
  ) {
    preSuper(new.target, (self) => {
      self._smokeEmitters = [];
      self._smokeEmitterPositions = [];
    });
    super(param1, param2, param3, param4, param5);
  }

  override update(): void {
    let _loc2_: SmokeEmitter | null = null;
    super.update();
    let _loc1_ = 0;
    while (_loc1_ < this._smokeEmitters.length) {
      _loc2_ = this._smokeEmitters[_loc1_];
      _loc2_.setActive(true);
      _loc2_.x = this.dspObj!.x + this._smokeEmitterPositions[_loc1_].x;
      _loc2_.y = this.dspObj!.y + this._smokeEmitterPositions[_loc1_].y;
      _loc2_.setStrength(1 - _loc1_ * 0.05);
      _loc1_++;
    }
  }

  protected override removeFromRenderer(): void {
    super.removeFromRenderer();
    let _loc1_ = 0;
    while (_loc1_ < 4) {
      this.emitterManager.removeEmitter(this._smokeEmitters[_loc1_]);
      _loc1_++;
    }
  }

  protected override setDisplayObject(param1: DisplayObject | null): void {
    let _loc4_: SmokeEmitter | null = null;
    super.setDisplayObject(param1);
    const _loc2_ = [new Point(-19, -50), new Point(-12, -44), new Point(12, -30), new Point(19, -20)];
    let _loc3_ = 0;
    while (_loc3_ < 4) {
      _loc4_ = new SmokeEmitter(this._container!);
      this._smokeEmitters.push(_loc4_);
      this._smokeEmitterPositions.push(as(_loc2_[_loc3_], Point)!);
      this.emitterManager.addEmitter(_loc4_);
      _loc3_++;
    }
  }

  protected get emitterManager(): EmitterManager {
    return as(this.renderer, ScrapAttackRenderer)!.effectsManager.emitterManager;
  }
}
