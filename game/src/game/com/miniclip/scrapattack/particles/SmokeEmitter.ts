// com.miniclip.scrapattack.particles.SmokeEmitter
//
// The original builds its four template models in the class's static initialiser, which Flash runs on first use.
// ES modules would run it at import time (trap 14), so initStatics() builds them on first construction instead.
// setStrength computes _interval from the old strength before storing the new one, as the original does.
import { as, int } from '../../../../../flash/as3';
import type { BitmapData } from '../../../../../flash/display/BitmapData';
import type { DisplayObjectContainer } from '../../../../../flash/display/DisplayObjectContainer';
import { MovieClip } from '../../../../../flash/display/MovieClip';
import { ColorMatrixFilter } from '../../../../../flash/filters/ColorMatrixFilter';
import { Point } from '../../../../../flash/geom/Point';
import { ClassUtil } from '../utils/ClassUtil';
import { Emitter } from './core/Emitter';
import type { IParticle } from './core/IParticle';
import { MovieClipParticle } from './core/MovieClipParticle';
import type { ParticleController } from './core/ParticleController';
import { ParticleModel } from './core/ParticleModel';
import { SmokePuffController } from './SmokePuffController';

export class SmokeEmitter extends Emitter {
  private static models: ParticleModel[] | null = null;

  private static viewClasses: string[] = [
    'assets.SmokePuff90',
    'assets.SmokePuff66',
    'assets.SmokePuff33',
    'assets.SmokePuff',
  ];

  private static initStatics(): ParticleModel[] {
    if (SmokeEmitter.models) {
      return SmokeEmitter.models;
    }
    const model1 = new ParticleModel();
    const model2 = new ParticleModel();
    const model3 = new ParticleModel();
    const model4 = new ParticleModel();
    model1.scale = 0.5;
    model1.deltaScale = 0.002;
    model1.alpha = 0.2;
    model1.deltaAlpha = 0.04;
    model1.startLife = 25;
    model1.velocity.y = -0.5;
    model2.scale = 0.6;
    model2.deltaScale = 0.003;
    model2.alpha = 0.2;
    model2.deltaAlpha = 0.04;
    model2.startLife = 33;
    model2.velocity.y = -0.8;
    model3.scale = 0.7;
    model3.deltaScale = 0.004;
    model3.alpha = 0.2;
    model3.deltaAlpha = 0.04;
    model3.startLife = 36;
    model3.velocity.y = -1.2;
    model4.scale = 0.8;
    model4.deltaScale = 0.005;
    model4.alpha = 0.2;
    model4.deltaAlpha = 0.04;
    model4.startLife = 40;
    model4.velocity.y = -1.5;
    SmokeEmitter.models = [model1, model2, model3, model4];
    return SmokeEmitter.models;
  }

  private _scale = 1;

  constructor(param1: DisplayObjectContainer) {
    SmokeEmitter.initStatics();
    super(param1);
    this._interval = 100;
  }

  // Never called in the original either.
  private static darken(param1: BitmapData, param2: number): void {
    param1.applyFilter(
      param1,
      param1.rect,
      new Point(),
      new ColorMatrixFilter([param2, 0, 0, 0, 0, 0, param2, 0, 0, 0, 0, 0, param2, 0, 0, 0, 0, 0, 1, 0]),
    );
  }

  setScale(param1: number): void {
    this._scale = param1;
  }

  override setStrength(param1: number): void {
    param1 = param1 > 1 ? 1 : param1 < 0 ? 0 : param1;
    this._interval = int(140 - 40 * this._strength);
    super.setStrength(param1);
  }

  protected override createController(): ParticleController | null {
    return new SmokePuffController();
  }

  protected override createModel(): ParticleModel | null {
    const models = SmokeEmitter.initStatics();
    const _loc1_ = int(Math.round(this._strength * (models.length - 1)));
    const _loc2_ = models[_loc1_].clone();
    _loc2_.scale = this._scale;
    _loc2_.velocity.x = Math.random() * 1 - 0.5;
    _loc2_.velocity.y += -(Math.random() * this._strength);
    _loc2_.position.x = this.x + Math.random() * 4 - 2;
    _loc2_.position.y = this.y + Math.random() * 4 - 2;
    return _loc2_;
  }

  protected override createView(): IParticle {
    const _loc1_ = int(Math.round(this._strength * (SmokeEmitter.viewClasses.length - 1)));
    return new MovieClipParticle(as(ClassUtil.getInstance(SmokeEmitter.viewClasses[_loc1_]), MovieClip)!);
  }
}
