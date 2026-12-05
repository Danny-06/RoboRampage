// com.miniclip.scrapattack.bonus.WeaponUpgradeBonusCommand
import { int } from '../../../../../flash/as3';
import type { RoboMe } from '../actors/robome/RoboMe';
import { ScrapAttackAudio } from '../sound/ScrapAttackAudio';
import { BonusCommand } from './BonusCommand';

export class WeaponUpgradeBonusCommand extends BonusCommand {
  private _weaponIndx: number;

  constructor(param1: RoboMe, param2: number) {
    super(param1);
    this._weaponIndx = int(param2);
  }

  override execute(): void {
    this._target.upgradeWeapon(this._weaponIndx);
    if (this._weaponIndx > -1) {
      this._target.selectWeapon(this._weaponIndx);
    }
    this._target.world.requestSoundEffect(ScrapAttackAudio.PICKED_UP_BONUS_15);
  }
}
