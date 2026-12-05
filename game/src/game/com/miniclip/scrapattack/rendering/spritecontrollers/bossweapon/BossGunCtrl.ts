// com.miniclip.scrapattack.rendering.spritecontrollers.bossweapon.BossGunCtrl
//
// `new _loc3_()` is stored in a MovieClip variable: an implicit coercion, so a cast that throws. gotoAndPlay(0)
// goes to the first frame, as Flash does.
import { as, asClass, cast } from '../../../../../../../flash/as3';
import { MovieClip } from '../../../../../../../flash/display/MovieClip';
import { Sprite } from '../../../../../../../flash/display/Sprite';
import { getDefinitionByName } from '../../../../../../../flash/utils/getDefinitionByName';
import type { BossState } from '../../../actors/bosses/states/BossState';
import { GunAttackState } from '../../../actors/bosses/states/GunAttackState';
import { BossWeaponCtrl } from './BossWeaponCtrl';

export class BossGunCtrl extends BossWeaponCtrl {
  private _gunState: GunAttackState | null;

  private _gunLeft: Sprite | null;

  private _gunLeftNozzle: MovieClip;

  private _gunRight: Sprite | null;

  private _gunRightNozzle: MovieClip;

  constructor(param1: Sprite, param2: BossState) {
    super(param1, param2);
    this._gunState = as(param2, GunAttackState);
    this._gunLeft = as(param1.getChildByName('leftgun'), Sprite);
    this._gunRight = as(param1.getChildByName('rightgun'), Sprite);
    const _loc3_ = asClass(getDefinitionByName('assets.BossFireNozzle'))!;
    this._gunLeftNozzle = cast(new _loc3_(), MovieClip)!;
    this._gunLeftNozzle.x = this._gunLeft!.width * 0.95;
    this._gunLeft!.addChild(this._gunLeftNozzle);
    this._gunRightNozzle = cast(new _loc3_(), MovieClip)!;
    this._gunRightNozzle.x = this._gunRight!.width * 0.95;
    this._gunRight!.addChild(this._gunRightNozzle);
  }

  override update(): void {
    this._gunLeft!.rotation = (this._gunState!.leftGun.angle * 180) / Math.PI;
    this._gunRight!.rotation = (this._gunState!.rightGun.angle * 180) / Math.PI;
    if (this._gunState!.leftGun.ready) {
      this._gunLeftNozzle.gotoAndPlay(0);
      this._gunRightNozzle.gotoAndPlay(0);
    }
    super.update();
  }
}
