// com.miniclip.scrapattack.rendering.spritecontrollers.BlimpSpCtrl
//
// Trap 20: SpriteController's constructor calls setDisplayObject, which sets `_gun`, `_body` and `_mySprite`, so
// they have no initialiser and start as null in preSuper. setDisplayObject passes the library symbol to the base
// class and then a new Sprite, as the original does.
import { as, preSuper } from '../../../../../../flash/as3';
import type { DisplayObject } from '../../../../../../flash/display/DisplayObject';
import type { DisplayObjectContainer } from '../../../../../../flash/display/DisplayObjectContainer';
import { MovieClip } from '../../../../../../flash/display/MovieClip';
import { Sprite } from '../../../../../../flash/display/Sprite';
import type { Actor } from '../../../box2dgame/actors/Actor';
import type { Renderer } from '../../../box2dgame/rendering/Renderer';
import { GlobalSettings } from '../../GlobalSettings';
import { Blimp } from '../../actors/blimps/Blimp';
import { RobotSpCtrl } from './RobotSpCtrl';

export class BlimpSpCtrl extends RobotSpCtrl {
  private _gun!: Sprite | null;

  private _body!: Sprite | null;

  private _mySprite!: Sprite | null;

  constructor(
    param1: Renderer | null,
    param2: DisplayObjectContainer | null,
    param3: number,
    param4: Actor | null = null,
    param5: unknown = null,
  ) {
    preSuper(new.target, (self) => {
      self._gun = null;
      self._body = null;
      self._mySprite = null;
    });
    super(param1, param2, param3, param4, param5);
  }

  override update(): void {
    let _loc1_: Blimp | null = null;
    let _loc2_: string | null = null;
    let _loc3_ = NaN;
    super.update();
    if (this._gfxInited) {
      _loc1_ = as(this.actor, Blimp)!;
      const body = this._body!;
      this.dspObj!.scaleX = _loc1_.orientation;
      this._gun!.rotation =
        _loc1_.orientation == 1
          ? (_loc1_.weaponAngle * 180) / Math.PI
          : 180 - (_loc1_.weaponAngle * 180) / Math.PI;
      _loc2_ = _loc1_.getPose();
      this._gun!.visible = _loc2_ == 'attacking';
      const pose = this._poses.get(_loc2_) ?? null;
      if (body.getChildAt(0) != pose) {
        body.removeChildAt(0);
        if (pose instanceof MovieClip) {
          pose.gotoAndPlay(1);
        }
        body.addChild(pose!);
      }
      body.rotation =
        (((_loc1_.orientation * this.actor!.linearVelocity.x) / GlobalSettings.flyingRobotMaxSpeed) * 20 -
          body.rotation) /
          25 +
        body.rotation;
      _loc3_ = 20;
      if (body.rotation > _loc3_) {
        body.rotation = _loc3_;
      }
      if (body.rotation < -_loc3_) {
        body.rotation = -_loc3_;
      }
      this.drawHit();
    }
  }

  protected override setDisplayObject(param1: DisplayObject | null): void {
    if (!(param1 instanceof Sprite)) {
      return;
    }
    const _loc2_ = param1;
    super.setDisplayObject(param1);
    if (param1) {
      super.setDisplayObject(new Sprite());
      this._mySprite = as(this.dspObj, Sprite);
      this._body = new Sprite();
      this.addPoseClip('travelling', _loc2_);
      this.addPoseClip('bombing', _loc2_);
      this.addPoseClip('hatch_opening', _loc2_);
      this.addPoseClip('hatch_closing', _loc2_);
      this.addPoseClip('deploying_gun', _loc2_);
      this.addPoseClip('attacking', _loc2_);
      this.addPoseClip('retracting_gun', _loc2_);
      this._poses.get('travelling')!.play();
      this._body.addChild(this._poses.get('travelling')!);
      this._gun = as(_loc2_.getChildByName('cannon'), Sprite);
      _loc2_.removeChild(this._gun!);
      this._mySprite!.addChild(this._gun!);
      this._mySprite!.addChild(this._body);
      if (this._gun) {
        this._gfxInited = true;
      }
    }
  }
}
