// com.miniclip.scrapattack.gadgets.Flamethrower: NOT PORTED (cut from the Phase 5 slice).
//
// The constructor keeps the original's settings so the inventory, HUD and weapon switching see the same values;
// upgrading and firing report through stub(). Ported in Phase 6.
import { Point } from '../../../../../flash/geom/Point';
import { stub } from '../../../../../runtime/stub';
import type { CharacterActor } from '../../box2dgame/actors/CharacterActor';
import { ScrapAttackAudio } from '../sound/ScrapAttackAudio';
import { UpgradeableGun } from './UpgradeableGun';

export class Flamethrower extends UpgradeableGun {
  constructor(param1: CharacterActor) {
    super(param1);
    this._symbolID = 'Flamethrower';
    this.reloadTime = 9;
    this.ammunitionSpeed = 4;
    this.automaticRepetition = true;
    this.length = 2.2;
    this.ammunition = -1;
    this.position = new Point(-0.726, -2.14);
    this.errorRate = 0.5;
    this._sound = ScrapAttackAudio.FLAMETHROWER_01;
  }

  override upgradeToLevel(param1: number): boolean {
    stub('Flamethrower.upgradeToLevel');
    return super.upgradeToLevel(param1);
  }

  protected override perform(): boolean {
    stub('Flamethrower.perform');
    return true;
  }
}
