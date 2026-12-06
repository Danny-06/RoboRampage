// com.miniclip.scrapattack.rendering.spritecontrollers.TazerRayMasked
//
// One ray's graphics: the tiled lightning, masked to the ray's length by a rectangle, a lightning ball at the end
// (smaller on a ray that hits nothing) and, on a ray from the gun, one at the origin, drawn with LIGHTEN. A ray
// between two enemies grows from nothing with a delayed tween of the mask's scaleX.
import { asClass, uint } from '../../../../../../flash/as3';
import { BlendMode } from '../../../../../../flash/display/constants';
import { Sprite } from '../../../../../../flash/display/Sprite';
import { getDefinitionByName } from '../../../../../../flash/utils/getDefinitionByName';
import { Regular } from '../../../../../../fl/transitions/easing/Regular';
import { DelayedTween } from '../utils/DelayedTween';
import { TazerRayTiling } from './TazerRayTiling';

export class TazerRayMasked extends Sprite {
  private _lightningBallEnd: Sprite;

  private _lightningBallEndLayer: Sprite;

  private _gunLevel: number;

  protected _tilingLightning: TazerRayTiling;

  protected _maskClip: Sprite;

  protected _rayLength = NaN;

  protected _maskTween: DelayedTween | null = null;

  protected _lightningBallOrigin: Sprite | null = null;

  constructor(param1: number, param2 = false, param3 = true) {
    super();
    param1 = uint(param1);
    this._gunLevel = param1;
    this._tilingLightning = new TazerRayTiling(param1);
    const _loc4_ = asClass<Sprite>(getDefinitionByName('assets.TaserLightningBallLevel' + param1))!;
    this._lightningBallEnd = new _loc4_();
    this.addChild(this._tilingLightning);
    this._lightningBallEndLayer = new Sprite();
    this._lightningBallEndLayer.addChild(this._lightningBallEnd);
    this.addChild(this._lightningBallEndLayer);
    if (param2) {
      this._lightningBallOrigin = new _loc4_();
      this._lightningBallOrigin.blendMode = BlendMode.LIGHTEN;
      this.addChild(this._lightningBallOrigin);
    }
    if (param3 == false) {
      this._lightningBallEnd.scaleX = this._lightningBallEnd.scaleY = 0.2 + (param1 / 10) * 1.7;
    }
    this._maskClip = new Sprite();
    this.setMaskWidth(100);
    this.addChild(this._maskClip);
    this._tilingLightning.mask = this._maskClip;
  }

  protected setMaskWidth(param1: number): void {
    this._maskClip.graphics.clear();
    this._maskClip.graphics.beginFill(16776960);
    this._maskClip.graphics.drawRect(-10, -36, param1 + 10, 72);
    this._maskClip.graphics.endFill();
    this._tilingLightning.setWidth(param1);
    this._lightningBallEnd.x = param1 - (1 + this._gunLevel * 1.5);
  }

  animateConnection(param1: number, param2: number): void {
    this.stopTween();
    this._maskClip.scaleX = 0;
    this._maskTween = new DelayedTween(this._maskClip, 'scaleX', Regular.easeIn, 0, 1, param2, true, param1);
  }

  updateLightningBall(): void {
    this._lightningBallEnd.rotation = Math.random() * 360;
    if (this._lightningBallOrigin) {
      this._lightningBallOrigin.rotation = Math.random() * 360;
    }
  }

  protected stopTween(): void {
    if (this._maskTween != null) {
      if (this._maskTween.isPlaying) {
        this._maskTween.stop();
        this._maskTween = null;
      }
    }
  }

  get rayLength(): number {
    return this._rayLength;
  }

  set rayLength(param1: number) {
    this._rayLength = param1;
    this.setMaskWidth(param1);
  }

  set rayRotation(param1: number) {
    this._tilingLightning.rotation = (param1 * 180) / Math.PI;
    this._maskClip.rotation = this._tilingLightning.rotation;
    this._lightningBallEndLayer.rotation = this._tilingLightning.rotation;
  }
}
