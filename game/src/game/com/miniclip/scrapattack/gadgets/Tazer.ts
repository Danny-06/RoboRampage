// com.miniclip.scrapattack.gadgets.Tazer: NOT PORTED (cut from the Phase 5 slice).
//
// The constructor keeps the original's settings so the inventory, HUD and weapon switching see the same values;
// upgrading, targeting and firing report through stub(). Ported in Phase 6.
import { Point } from '../../../../../flash/geom/Point';
import { stub } from '../../../../../runtime/stub';
import type { CharacterActor } from '../../box2dgame/actors/CharacterActor';
import { ScrapAttackAudio } from '../sound/ScrapAttackAudio';
import { UpgradeableGun } from './UpgradeableGun';

export class Tazer extends UpgradeableGun {
  constructor(param1: CharacterActor) {
    super(param1);
    this._symbolID = 'Tazer';
    this.reloadTime = 30;
    this._actionTime = this.reloadTime + 1;
    this.ammunitionSpeed = 2;
    this.automaticRepetition = true;
    this.length = 2.4;
    this.ammunition = -1;
    this.position = new Point(0, -2.35);
    this._sound = ScrapAttackAudio.TAZER_BUZZING_01;
  }

  override upgradeToLevel(param1: number): boolean {
    stub('Tazer.upgradeToLevel');
    return super.upgradeToLevel(param1);
  }

  protected override perform(): boolean {
    stub('Tazer.perform');
    return true;
  }
}
