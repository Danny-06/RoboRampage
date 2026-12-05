// com.miniclip.scrapattack.rendering.spritecontrollers.bossweapon.BossWeaponCtrl
//
// `_bossState` and `_poseSp` are set and never read, as in the original.
import type { Sprite } from '../../../../../../../flash/display/Sprite';
import type { BossState } from '../../../actors/bosses/states/BossState';

export class BossWeaponCtrl {
  private _bossState: BossState;

  private _poseSp: Sprite;

  constructor(param1: Sprite, param2: BossState) {
    this._poseSp = param1;
    this._bossState = param2;
  }

  update(): void {}
}
