// com.miniclip.scrapattack.particles.ExplosionEmitter
//
// The original fills `views` from the asset library in its static initialiser, which Flash runs on first use, after
// the assets have loaded. At import time they have not (trap 14), so initStatics() fills it on first construction.
//
// startLife is an int field in the original, so the random life is cut to a whole number. Without int() the life
// never reaches 0 in ParticleController.update and the particle is never removed (trap 1; found in Phase 6).
import { as, int } from '../../../../../flash/as3';
import { BitmapData } from '../../../../../flash/display/BitmapData';
import type { DisplayObjectContainer } from '../../../../../flash/display/DisplayObjectContainer';
import { Rectangle } from '../../../../../flash/geom/Rectangle';
import { ClassUtil } from '../utils/ClassUtil';
import { BitmapParticle } from './core/BitmapParticle';
import { Emitter } from './core/Emitter';
import type { IParticle } from './core/IParticle';
import { ParticleModel } from './core/ParticleModel';

export class ExplosionEmitter extends Emitter {
  private static views: (BitmapData | null)[] | null = null;

  private static initStatics(): (BitmapData | null)[] {
    if (ExplosionEmitter.views) {
      return ExplosionEmitter.views;
    }
    const views: (BitmapData | null)[] = [];
    views[0] = as(ClassUtil.getInstance('assets.Shrapnel01'), BitmapData);
    views[1] = as(ClassUtil.getInstance('assets.Shrapnel02'), BitmapData);
    views[2] = as(ClassUtil.getInstance('assets.Shrapnel03'), BitmapData);
    views[3] = as(ClassUtil.getInstance('assets.Shrapnel04'), BitmapData);
    views[4] = as(ClassUtil.getInstance('assets.Shrapnel05'), BitmapData);
    views[5] = as(ClassUtil.getInstance('assets.Shrapnel06'), BitmapData);
    views[6] = as(ClassUtil.getInstance('assets.Shrapnel07'), BitmapData);
    views[7] = as(ClassUtil.getInstance('assets.Shrapnel08'), BitmapData);
    ExplosionEmitter.views = views;
    return views;
  }

  constructor(param1: DisplayObjectContainer) {
    ExplosionEmitter.initStatics();
    super(param1);
    this._interval = Emitter.INTERVAL_ONCE;
    this._particlesPerPulse = 3;
    this._spawnArea = new Rectangle(-10, -10, 20, 20);
  }

  protected override createModel(): ParticleModel | null {
    const _loc1_ = new ParticleModel();
    _loc1_.position.x = this.x + this._spawnArea.x + Math.random() * this._spawnArea.width;
    _loc1_.position.y = this.y + this._spawnArea.y + Math.random() * this._spawnArea.height;
    const _loc2_ = this._strength * 16;
    _loc1_.velocity.x = Math.random() * _loc2_ - _loc2_ / 2;
    _loc1_.velocity.y = Math.random() * _loc2_ - _loc2_ / 2;
    _loc1_.gravity.y = 0.5;
    _loc1_.scale = 0.5 + Math.random() * 0.5;
    _loc1_.rotation = Math.random() * 360;
    _loc1_.deltaRotation = 8 - Math.random() * 16;
    _loc1_.startLife = int(40 + Math.random() * 10);
    return _loc1_;
  }

  protected override createView(): IParticle {
    const views = ExplosionEmitter.initStatics();
    const _loc1_ = int(Math.random() * (views.length - 1));
    return new BitmapParticle(views[_loc1_]);
  }
}
