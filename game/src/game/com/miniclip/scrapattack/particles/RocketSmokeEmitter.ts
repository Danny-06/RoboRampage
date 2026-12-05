// com.miniclip.scrapattack.particles.RocketSmokeEmitter
import { as } from '../../../../../flash/as3';
import type { DisplayObjectContainer } from '../../../../../flash/display/DisplayObjectContainer';
import { MovieClip } from '../../../../../flash/display/MovieClip';
import { ClassUtil } from '../utils/ClassUtil';
import { Emitter } from './core/Emitter';
import type { IParticle } from './core/IParticle';
import { MovieClipParticle } from './core/MovieClipParticle';
import type { ParticleController } from './core/ParticleController';
import { ParticleModel } from './core/ParticleModel';
import { SmokePuffController } from './SmokePuffController';

export class RocketSmokeEmitter extends Emitter {
  constructor(param1: DisplayObjectContainer) {
    super(param1);
    this._interval = 100;
  }

  protected override createController(): ParticleController | null {
    return new SmokePuffController();
  }

  protected override createModel(): ParticleModel | null {
    const _loc1_ = new ParticleModel();
    _loc1_.velocity.x = Math.random() - 0.5;
    _loc1_.velocity.y = Math.random() - 0.5;
    _loc1_.position.x = this.x;
    _loc1_.position.y = this.y;
    _loc1_.alpha = 0.2;
    _loc1_.deltaAlpha = 0.05;
    _loc1_.startLife = 40;
    return _loc1_;
  }

  protected override createView(): IParticle {
    return new MovieClipParticle(as(ClassUtil.getInstance('assets.SmokePuff66'), MovieClip)!);
  }
}
