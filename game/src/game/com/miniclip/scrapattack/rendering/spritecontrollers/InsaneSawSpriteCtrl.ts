// com.miniclip.scrapattack.rendering.spritecontrollers.InsaneSawSpriteCtrl
//
// Trap 20: the original sets `_effectsContainer` and `_insaneSaw` before super(...), and SpriteController's
// constructor calls setDisplayObject and addToRenderer → update, which read and set this class's fields. So every
// field has no initialiser and is set in preSuper (the two offset arrays first, as ActionScript runs field
// initialisers before the constructor body). `_arm` is declared and never used, as in the original.
import { as, int, preSuper } from '../../../../../../flash/as3';
import type { DisplayObject } from '../../../../../../flash/display/DisplayObject';
import type { DisplayObjectContainer } from '../../../../../../flash/display/DisplayObjectContainer';
import { MovieClip } from '../../../../../../flash/display/MovieClip';
import { Sprite } from '../../../../../../flash/display/Sprite';
import { Point } from '../../../../../../flash/geom/Point';
import type { Actor } from '../../../box2dgame/actors/Actor';
import type { Renderer } from '../../../box2dgame/rendering/Renderer';
import { InsaneSaw } from '../../actors/insanesaw/InsaneSaw';
import { SparkEmitter } from '../../particles/SparkEmitter';
import { RobotSpCtrl } from './RobotSpCtrl';

export class InsaneSawSpriteCtrl extends RobotSpCtrl {
  private _effectsContainer!: DisplayObjectContainer | null;

  private _wheel!: Sprite | null;

  private _head!: Sprite | null;

  private _insaneSaw!: InsaneSaw | null;

  private _arm!: Sprite | null;

  private _mySprite!: Sprite | null;

  private _sawOffsetsX!: number[];

  private _sawOffsetsY!: number[];

  private _sparkEmitter!: SparkEmitter | null;

  constructor(
    param1: Renderer | null,
    param2: DisplayObjectContainer | null,
    param3: DisplayObjectContainer | null,
    param4: number,
    param5: Actor | null = null,
    param6: Sprite | null = null,
  ) {
    preSuper(new.target, (self) => {
      self._effectsContainer = null;
      self._wheel = null;
      self._head = null;
      self._insaneSaw = null;
      self._arm = null;
      self._mySprite = null;
      self._sawOffsetsX = [
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, -2, -3, -3, -4, -4, -5, -5, -5, -5, -6, -7, -8, -9, -10, -11, -12,
        -13, -13, -13, -13, -13, -13, -13, -13, -13, -13, -13, -13, -13, -13, -11, -8, -6, -1,
      ];
      self._sawOffsetsY = [
        0, -1, -2, -3, -4, -5, -6, -7, -8, -9, -13, -14, -15, -16, -17, -18, -19, -21, -22, -23, -24, -24,
        -25, -25, -26, -26, -27, -28, -29, -30, -30, -30, -30, -30, -30, -30, -30, -30, -30, -30, -25, -20,
        -15, -10, -5,
      ];
      self._sparkEmitter = null;
      self._effectsContainer = param3;
      self._insaneSaw = as(param5, InsaneSaw);
    });
    super(param1, param2, param4, param5, param6);
  }

  override update(): void {
    let _loc3_: MovieClip | null = null;
    let _loc4_ = 0;
    let _loc5_ = 0;
    let _loc6_ = NaN;
    let _loc7_ = NaN;
    let _loc8_ = NaN;
    let _loc9_ = NaN;
    let _loc10_ = NaN;
    let _loc11_: Point | null = null;
    let _loc12_: Point | null = null;
    let _loc13_: Point | null = null;
    const insaneSaw = this._insaneSaw!;
    const _loc1_ = insaneSaw.getPose();
    const _loc2_ = insaneSaw.motorAngle;
    this._wheel!.rotation = (_loc2_ * 180) / Math.PI;
    this._wheel!.visible = _loc1_ == 'defending' || _loc1_ == 'following' || _loc1_ == 'charging';
    if (this._wheel!.visible) {
      if (insaneSaw.orientation != 0) {
        this._head!.scaleX =
          insaneSaw.orientation > 0 ? Math.abs(this._head!.scaleX) : -Math.abs(this._head!.scaleX);
      }
    }
    if (this._head!.getChildAt(0) != this._poses.get(_loc1_)) {
      this._head!.removeChildAt(0);
      this._poses.get(_loc1_)!.gotoAndPlay(1);
      this._head!.addChild(this._poses.get(_loc1_)!);
    }
    if (insaneSaw.sawContact && Boolean(insaneSaw.sawContactInfo)) {
      _loc3_ = as(this._poses.get(_loc1_), MovieClip)!;
      _loc4_ = int(this._sawOffsetsX.length);
      _loc5_ = _loc3_.currentFrame;
      _loc6_ = insaneSaw.angle;
      _loc7_ = (45 + this._sawOffsetsX[_loc5_ % _loc4_]) * insaneSaw.orientation;
      _loc8_ = -55 + this._sawOffsetsY[_loc5_ % _loc4_];
      if (insaneSaw.orientation == -1) {
        _loc7_ -= 15;
      }
      _loc9_ = _loc7_ * Math.cos(_loc6_) - _loc8_ * Math.sin(_loc6_);
      _loc10_ = Math.sin(_loc6_) * _loc7_ + Math.cos(_loc6_) * _loc8_;
      this._sparkEmitter!.x = this._mySprite!.x + _loc9_;
      this._sparkEmitter!.y = this._mySprite!.y + _loc10_;
      _loc11_ = insaneSaw.sawContactInfo!.actorA!.position;
      _loc12_ = insaneSaw.sawContactInfo!.actorB!.position;
      _loc13_ = new Point(_loc11_.x - _loc12_.x, _loc11_.y - _loc12_.y);
      _loc13_.normalize(1);
      this._sparkEmitter!.setVelocity(_loc13_);
      this._sparkEmitter!.setActive(true);
    } else {
      this._sparkEmitter!.setActive(false);
    }
    super.update();
    this.drawHit();
  }

  protected override setDisplayObject(param1: DisplayObject | null): void {
    if (!(param1 instanceof Sprite)) {
      return;
    }
    const _loc2_ = param1;
    super.setDisplayObject(new Sprite());
    this._mySprite = as(this.dspObj, Sprite);
    this._wheel = as(_loc2_.getChildByName('wheel'), MovieClip);
    this._head = new Sprite();
    this._mySprite!.addChild(this._head);
    this._mySprite!.addChild(this._wheel!);
    this.addPoseClip('following', _loc2_);
    this.addPoseClip('defending', _loc2_);
    this.addPoseClip('charging', _loc2_);
    this.addPoseClip('turning', _loc2_);
    this.addPoseClip('excited', _loc2_);
    this._head.addChild(this._poses.get('following')!);
    this._poses.get('following')!.play();
  }

  protected override addToRenderer(): void {
    this._sparkEmitter = new SparkEmitter(this._effectsContainer!);
    this._sparkEmitter.setActive(false);
    this.emitterManager.addEmitter(this._sparkEmitter);
    super.addToRenderer();
  }

  protected override removeFromRenderer(): void {
    super.removeFromRenderer();
    this.emitterManager.removeEmitter(this._sparkEmitter!);
  }
}
