// com.miniclip.scrapattack.rendering.spritecontrollers.DroneBopperSpCtrl
//
// SpriteController's constructor calls setDisplayObject, which sets `_cargo`, `_body` and `_mySprite`: they have
// no initialiser (useDefineForClassFields is off, so they keep what it stored). setDisplayObject passes the library
// symbol to the base class and then a new Sprite, as the original does. It makes a pose for every child of the
// symbol, counting up while each pose leaves the symbol as it is put in a pose, as the original does; it reads
// the drone's cargo, which the wave always gives it. `_storedRotation` is never used, as in the original.
import { as } from '../../../../../../flash/as3';
import type { DisplayObject } from '../../../../../../flash/display/DisplayObject';
import type { DisplayObjectContainer } from '../../../../../../flash/display/DisplayObjectContainer';
import { MovieClip } from '../../../../../../flash/display/MovieClip';
import { Sprite } from '../../../../../../flash/display/Sprite';
import type { Actor } from '../../../box2dgame/actors/Actor';
import type { Renderer } from '../../../box2dgame/rendering/Renderer';
import { DroneBopperActor } from '../../actors/dronebopper/DroneBopperActor';
import { ClassUtil } from '../../utils/ClassUtil';
import { RobotSpCtrl } from './RobotSpCtrl';

export class DroneBopperSpCtrl extends RobotSpCtrl {
  private _cargo!: Sprite | null;

  private _body!: Sprite;

  private _mySprite!: Sprite | null;

  private _storedRotation = 0;

  constructor(
    param1: Renderer | null,
    param2: DisplayObjectContainer | null,
    param3: number,
    param4: Actor | null = null,
    param5: unknown = null,
  ) {
    super(param1, param2, param3, param4, param5);
  }

  private get droneBopper(): DroneBopperActor {
    return as(this.actor, DroneBopperActor)!;
  }

  override update(): void {
    let _loc1_: DroneBopperActor | null = null;
    let _loc2_: string | null = null;
    super.update();
    if (this._gfxInited) {
      _loc1_ = this.droneBopper;
      _loc2_ = _loc1_.getPose();
      if (this._body.getChildAt(0) != this._poses.get(_loc2_)) {
        this._body.removeChildAt(0);
        if (this._poses.get(_loc2_) instanceof MovieClip) {
          this._poses.get(_loc2_)!.gotoAndPlay(1);
        }
        this._body.addChild(this._poses.get(_loc2_)!);
      }
      if (this.droneBopper.cargo == null) {
        if (this._cargo != null) {
          this._mySprite!.removeChild(this._cargo);
          this._cargo = null;
        }
      }
      this.drawHit();
    }
  }

  protected override setDisplayObject(param1: DisplayObject | null): void {
    let _loc3_ = 0;
    let _loc4_: Sprite | null = null;
    let _loc5_: DisplayObject | null = null;
    if (!(param1 instanceof Sprite)) {
      return;
    }
    const _loc2_ = param1;
    super.setDisplayObject(param1);
    if (param1) {
      super.setDisplayObject(new Sprite());
      this._mySprite = as(this.dspObj, Sprite);
      this._body = new Sprite();
      _loc3_ = 0;
      while (_loc3_ < _loc2_.numChildren) {
        _loc5_ = _loc2_.getChildAt(_loc3_);
        this.addPoseClip(_loc5_.name, _loc2_);
        _loc3_++;
      }
      this._poses.get('fly')!.play();
      this._body.addChild(this._poses.get('fly')!);
      _loc4_ = as(ClassUtil.getInstance('assets.' + this.droneBopper.cargo!.symbolID), Sprite);
      this._cargo = as(_loc4_!.getChildByName('cargo'), Sprite);
      if (this._cargo) {
        this._mySprite!.addChild(this._cargo);
      }
      this._mySprite!.addChild(this._body);
      this._gfxInited = true;
    }
  }
}
