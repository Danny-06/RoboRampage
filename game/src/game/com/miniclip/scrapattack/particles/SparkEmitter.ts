// com.miniclip.scrapattack.particles.SparkEmitter
import type { DisplayObjectContainer } from '../../../../../flash/display/DisplayObjectContainer';
import { Rectangle } from '../../../../../flash/geom/Rectangle';
import { Emitter } from './core/Emitter';
import type { IParticle } from './core/IParticle';
import type { ParticleController } from './core/ParticleController';
import { ParticleModel } from './core/ParticleModel';
import { Spark } from './Spark';
import { SparkController } from './SparkController';

export class SparkEmitter extends Emitter {
  constructor(param1: DisplayObjectContainer) {
    super(param1);
    this._interval = 30;
    this._particlesPerPulse = 1;
    this._spawnArea = new Rectangle(-1, -1, 2, 2);
  }

  protected override createModel(): ParticleModel | null {
    const _loc1_ = new ParticleModel();
    _loc1_.position.x = this.x + this._spawnArea.x + Math.random() * this._spawnArea.width;
    _loc1_.position.y = this.y + this._spawnArea.y + Math.random() * this._spawnArea.height;
    _loc1_.velocity.x = Math.random() * 10 - 5;
    _loc1_.velocity.y = -(Math.random() * 8 * this._strength);
    _loc1_.velocity.x += this._velocity.x * 4;
    _loc1_.velocity.y += this._velocity.y * 4;
    _loc1_.gravity.y = 0.5;
    _loc1_.rotation = Math.random() * 360;
    _loc1_.deltaRotation = 8 - Math.random() * 16;
    _loc1_.alpha = 0.5 + Math.random() * 0.5;
    _loc1_.startLife = 20;
    return _loc1_;
  }

  protected override createController(): ParticleController | null {
    return new SparkController();
  }

  protected override createView(): IParticle {
    return new Spark();
  }
}
