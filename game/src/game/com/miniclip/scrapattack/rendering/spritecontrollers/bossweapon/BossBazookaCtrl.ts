// com.miniclip.scrapattack.rendering.spritecontrollers.bossweapon.BossBazookaCtrl
import { as } from '../../../../../../../flash/as3';
import { Sprite } from '../../../../../../../flash/display/Sprite';
import { BazookaAttackState } from '../../../actors/bosses/states/BazookaAttackState';
import type { BossState } from '../../../actors/bosses/states/BossState';
import { BossWeaponCtrl } from './BossWeaponCtrl';

export class BossBazookaCtrl extends BossWeaponCtrl {
  private _bazookaState: BazookaAttackState | null;

  private _bazookaSprite: Sprite | null;

  constructor(param1: Sprite, param2: BossState) {
    super(param1, param2);
    this._bazookaState = as(param2, BazookaAttackState);
    this._bazookaSprite = as(param1.getChildByName('launcher'), Sprite);
  }

  override update(): void {
    this._bazookaSprite!.rotation = -90 + (this._bazookaState!.gun.angle * 180) / Math.PI;
    super.update();
  }
}
