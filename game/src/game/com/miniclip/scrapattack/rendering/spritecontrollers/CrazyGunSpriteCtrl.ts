// com.miniclip.scrapattack.rendering.spritecontrollers.CrazyGunSpriteCtrl
//
// SpriteController's constructor calls setDisplayObject, which sets this class's fields: none has an initialiser
// (useDefineForClassFields is off, so they keep what it stored). The fire nozzle is made visible whether or not
// the gun is shooting, as in the original.
import { as, cast } from '../../../../../../flash/as3';
import type { DisplayObject } from '../../../../../../flash/display/DisplayObject';
import type { DisplayObjectContainer } from '../../../../../../flash/display/DisplayObjectContainer';
import { MovieClip } from '../../../../../../flash/display/MovieClip';
import { Sprite } from '../../../../../../flash/display/Sprite';
import type { Actor } from '../../../box2dgame/actors/Actor';
import type { Renderer } from '../../../box2dgame/rendering/Renderer';
import { CrazyGun } from '../../actors/crazygun/CrazyGun';
import { RobotSpCtrl } from './RobotSpCtrl';

export class CrazyGunSpriteCtrl extends RobotSpCtrl {
  private _wheelA!: Sprite | null;

  private _wheelB!: Sprite | null;

  private _body!: Sprite;

  private _base!: Sprite | null;

  private _gun!: Sprite | null;

  private _fireNozzle!: MovieClip | null;

  private _mySprite!: Sprite | null;

  constructor(
    param1: Renderer | null,
    param2: DisplayObjectContainer | null,
    param3: number,
    param4: Actor | null = null,
    param5: Sprite | null = null,
  ) {
    super(param1, param2, param3, param4, param5);
  }

  override update(): void {
    let _loc3_ = NaN;
    let _loc4_: CrazyGun | null = null;
    const _loc1_ = as(this.actor, CrazyGun)!;
    const _loc2_ = _loc1_.getPose();
    if (this._body.getChildAt(0) != this._poses.get(_loc2_)) {
      this._body.removeChildAt(0);
      this._poses.get(_loc2_)!.gotoAndPlay(1);
      this._body.addChild(this._poses.get(_loc2_)!);
    }
    if (_loc2_ == 'attacking' && Boolean(this._gun)) {
      _loc3_ =
        _loc1_.orientation == 1
          ? (_loc1_.weaponAngle * 180) / Math.PI
          : 180 - (_loc1_.weaponAngle * 180) / Math.PI;
      this._gun!.rotation = _loc3_;
      _loc4_ = as(this.actor, CrazyGun)!;
      if (_loc4_.weapon.isShooting) {
        this._fireNozzle!.visible = true;
      } else {
        this._fireNozzle!.visible = true;
      }
    }
    if (_loc2_ != 'turning') {
      this._body.scaleX = _loc1_.orientation;
    } else {
      this._body.scaleX = -_loc1_.orientation;
    }
    this._wheelA!.rotation = (_loc1_.wheelAngleA * 180) / Math.PI;
    this._wheelB!.rotation = (_loc1_.wheelAngleB * 180) / Math.PI;
    super.update();
    this.dspObj!.rotation = (-_loc1_.baseAngle * 180) / Math.PI;
    this._body.rotation = -this.dspObj!.rotation;
    this.drawHit();
  }

  protected override setDisplayObject(param1: DisplayObject | null): void {
    if (!(param1 instanceof Sprite)) {
      return;
    }
    const _loc2_ = param1;
    super.setDisplayObject(new Sprite());
    this._mySprite = as(this.dspObj, Sprite);
    this._body = new Sprite();
    this._wheelA = as(_loc2_.getChildByName('wheelA'), MovieClip);
    this._wheelB = as(_loc2_.getChildByName('wheelB'), MovieClip);
    this._base = as(_loc2_.getChildByName('base'), Sprite);
    this.addPoseClip('walking', _loc2_);
    this.addPoseClip('attacking', _loc2_);
    this.addPoseClip('turning', _loc2_);
    this.addPoseClip('cocking', _loc2_);
    this.addPoseClip('cackling', _loc2_);
    this.addPoseClip('throwing', _loc2_);
    this._mySprite!.addChild(this._base!);
    this._mySprite!.addChild(this._body);
    this._mySprite!.addChild(this._wheelA!);
    this._mySprite!.addChild(this._wheelB!);
    this._gun = as(this._poses.get('attacking')!.getChildByName('gun'), Sprite);
    const _loc3_ = 'walking';
    this._body.addChild(this._poses.get(_loc3_)!);
    this._poses.get(_loc3_)!.play();
    const _loc4_ = this.getSymbolClass('EnemyFireNozzle');
    this._fireNozzle = cast(new _loc4_(), MovieClip);
    const _loc5_ = as(this._gun!.getChildByName('nozzleContainer'), MovieClip)!;
    _loc5_.addChild(this._fireNozzle!);
  }
}
