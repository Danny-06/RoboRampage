// com.miniclip.scrapattack.bonus.WeaponEnablerBonusCommand
import { uint } from '../../../../../flash/as3';
import type { RoboMe } from '../actors/robome/RoboMe';
import { ScrapAttackAudio } from '../sound/ScrapAttackAudio';
import { BonusCommand } from './BonusCommand';

export class WeaponEnablerBonusCommand extends BonusCommand {
  private _weaponIndx: number;

  constructor(param1: RoboMe, param2: number) {
    super(param1);
    this._weaponIndx = uint(param2);
  }

  override execute(): void {
    this._target.enableWeapon(this._weaponIndx);
    this._target.selectWeapon(this._weaponIndx);
    this._target.world.requestSoundEffect(ScrapAttackAudio.PICKED_UP_BONUS_15);
  }
}
