// com.miniclip.scrapattack.particles.ShellEjectEmitter
//
// startLife is an int field in the original, so the random life is cut to a whole number. Without int() the life
// never reaches 0 in ParticleController.update and the particle is never removed (trap 1; found in Phase 6).
import { int } from '../../../../../flash/as3';
import type { DisplayObjectContainer } from '../../../../../flash/display/DisplayObjectContainer';
import { Rectangle } from '../../../../../flash/geom/Rectangle';
import { Emitter } from './core/Emitter';
import type { IParticle } from './core/IParticle';
import { ParticleModel } from './core/ParticleModel';
import { TestBitmap } from './core/TestBitmap';

export class ShellEjectEmitter extends Emitter {
  constructor(param1: DisplayObjectContainer) {
    super(param1);
    this._interval = 100;
    this._spawnArea = new Rectangle(-2, -2, 4, 4);
  }

  protected override createModel(): ParticleModel | null {
    const _loc1_ = new ParticleModel();
    _loc1_.position.x = this.x + this._spawnArea.x + Math.random() * this._spawnArea.width;
    _loc1_.position.y = this.y + this._spawnArea.y + Math.random() * this._spawnArea.height;
    _loc1_.velocity.x = this._velocity.x * Math.random();
    _loc1_.velocity.y = -2;
    _loc1_.gravity.y = 0.5;
    _loc1_.scale = 1;
    _loc1_.alpha = 0.5 + Math.random() * 0.5;
    _loc1_.startLife = int(15 + Math.random() * 5);
    return _loc1_;
  }

  protected override createView(): IParticle {
    return new TestBitmap();
  }
}
