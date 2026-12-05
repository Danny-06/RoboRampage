// com.miniclip.scrapattack.particles.RicochetEmitter
//
// startLife is an int field in the original, so the random life is cut to a whole number. Without int() the life
// never reaches 0 in ParticleController.update and the particle is never removed (trap 1; found in Phase 6).
import { int } from '../../../../../flash/as3';
import type { DisplayObjectContainer } from '../../../../../flash/display/DisplayObjectContainer';
import { Rectangle } from '../../../../../flash/geom/Rectangle';
import { Emitter } from './core/Emitter';
import type { IParticle } from './core/IParticle';
import { ParticleModel } from './core/ParticleModel';
import { Ricochet } from './Ricochet';

export class RicochetEmitter extends Emitter {
  constructor(param1: DisplayObjectContainer) {
    super(param1);
    this._interval = Emitter.INTERVAL_ONCE;
    this._particlesPerPulse = 2;
    this._spawnArea = new Rectangle(-1, -1, 2, 2);
  }

  protected override createModel(): ParticleModel | null {
    const _loc1_ = new ParticleModel();
    _loc1_.position.x = this.x;
    _loc1_.position.y = this.y;
    _loc1_.velocity.x = Math.random() * 2 - 1;
    _loc1_.velocity.y = -(Math.random() * 6 * this._strength);
    _loc1_.gravity.y = 0.5;
    _loc1_.scale = 0.5 + Math.random() * 0.5;
    _loc1_.rotation = Math.random() * 360;
    _loc1_.alpha = 0.5 + Math.random() * 0.5;
    _loc1_.startLife = int(10 + Math.random() * 10);
    return _loc1_;
  }

  protected override createView(): IParticle {
    return new Ricochet();
  }
}
