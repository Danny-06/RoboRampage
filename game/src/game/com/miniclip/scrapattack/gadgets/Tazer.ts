// com.miniclip.scrapattack.gadgets.Tazer
//
// A shot (perform, once per reload) picks the targets and makes the rays (TazerTargetFinder.updateTargets); every
// step while the trigger is held moves the rays and does `_damagePerFrame` to each actor a ray ends on, and both
// use ammunition. Its reach grows with the level (250 to 750 pixels at 30 pixels per metre). switchToAnotherWeapon
// removes the rays and, unlike BaseWeapon's, does not call stopShooting, as in the original. The HUD and the
// message call it "TASER".
import { int } from '../../../../../flash/as3';
import { Point } from '../../../../../flash/geom/Point';
import type { CharacterActor } from '../../box2dgame/actors/CharacterActor';
import { TextMessage } from '../../box2dgame/events/TextMessage';
import { AwardsManager } from '../awards/AwardsManager';
import { ScrapAttackAudio } from '../sound/ScrapAttackAudio';
import { TazerTargetFinder } from './TazerTargetFinder';
import { UpgradeableGun } from './UpgradeableGun';

export class Tazer extends UpgradeableGun {
  private _tazerTargetFinder: TazerTargetFinder;

  private _damagePerFrame = 0.5;

  private _gunPosRelative: Point;

  private _gunVectorRelative: Point;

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
    this._gunPosRelative = new Point(0, 0);
    this._gunVectorRelative = new Point(0, 0);
    this._tazerTargetFinder = new TazerTargetFinder(param1);
    this._sound = ScrapAttackAudio.TAZER_BUZZING_01;
  }

  protected override perform(): boolean {
    this.updateGunPos();
    this._tazerTargetFinder.updateTargets(this._gunPosRelative, this._gunVectorRelative, this._upgradeLevel);
    this.decreaseAmmo();
    return true;
  }

  protected override onStep(): void {
    this._bulletInfoIsCached = false;
    if (Boolean(this._target) && this._inUse) {
      this.updateGunPos();
      this._tazerTargetFinder.stepRays(this._gunPosRelative, this._gunVectorRelative, this._damagePerFrame);
      this.decreaseAmmo();
    } else {
      this._tazerTargetFinder.resetAllRays();
    }
  }

  protected override downgradeToNextLevelWithAmmo(): void {
    super.downgradeToNextLevelWithAmmo();
    this._tazerTargetFinder.resetAllRays();
  }

  override switchToThisWeapon(): void {
    this._owner.world.requestSoundEffect(ScrapAttackAudio.TAZER_PREPARING);
  }

  override switchToAnotherWeapon(): void {
    this._tazerTargetFinder.resetAllRays();
  }

  override startShooting(): void {
    super.startShooting();
    this._owner.world.requestSoundEffect(this._sound!);
  }

  override stopShooting(): void {
    super.stopShooting();
    this._tazerTargetFinder.resetAllRays();
    this._owner.world.requestSoundEffectStop(this._sound!);
  }

  private updateGunPos(): void {
    const _loc1_ = this.position.add(this._owner.position);
    const _loc2_ = new Point(this._target!.x - _loc1_.x, this._target!.y - _loc1_.y);
    let _loc3_ = _loc2_.clone();
    _loc3_.normalize(this.length);
    this._gunVectorRelative = _loc3_.clone();
    _loc3_ = _loc3_.add(_loc1_);
    this._gunPosRelative = _loc3_.subtract(this._owner.position);
  }

  override upgradeToLevel(param1: number): boolean {
    param1 = int(param1);
    const _loc2_ = super.upgradeToLevel(param1);
    switch (param1) {
      case 1:
        this._maxAmmo = -1;
        break;
      case 2:
        this._ammunitionByLevel[2] += 500;
        this._maxAmmo = this._ammunitionByLevel[2];
        this._maxAmmunitionByLevel[2] = this._maxAmmo;
        break;
      case 3:
        this._ammunitionByLevel[3] += 500;
        this._maxAmmo = this._ammunitionByLevel[3];
        this._maxAmmunitionByLevel[3] = this._maxAmmo;
        break;
      case 4:
      case 5:
        this._ammunitionByLevel[4] += 500;
        this._maxAmmo = this._ammunitionByLevel[4];
        this._maxAmmunitionByLevel[4] = this._maxAmmo;
        this._owner.world.giveAward(AwardsManager.AWARD_TAZER_ON_MAX);
        this._owner.world.requestMessage(new TextMessage(2, 'TASER ON MAX!', ''));
    }
    this.upgradeGunSettingsCurrLevel();
    return _loc2_;
  }

  protected override upgradeGunSettingsCurrLevel(): void {
    const _loc1_ = 30;
    this._owner.world.requestSoundEffectStop(this._sound!);
    switch (this._upgradeLevel) {
      case 1:
        this._sound = ScrapAttackAudio.TAZER_BUZZING_01;
        this._damagePerFrame = 0.5;
        this._tazerTargetFinder.gunReach = 250 / _loc1_;
        break;
      case 2:
        this._sound = ScrapAttackAudio.TAZER_BUZZING_02;
        this._damagePerFrame = 1;
        this._tazerTargetFinder.gunReach = 400 / _loc1_;
        break;
      case 3:
        this._sound = ScrapAttackAudio.TAZER_BUZZING_03;
        this._damagePerFrame = 1.3;
        this._tazerTargetFinder.gunReach = 575 / _loc1_;
        break;
      case 4:
        this._sound = ScrapAttackAudio.TAZER_BUZZING_04;
        this._damagePerFrame = 1.8;
        this._tazerTargetFinder.gunReach = 750 / _loc1_;
    }
  }
}
