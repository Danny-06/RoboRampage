// com.miniclip.scrapattack.gadgets.Flamethrower
//
// perform fires two flames: the visible one and a short invisible one (no symbol, 0.5 s, 5 damage points). Both
// take the position of the first bulletInfoCustom call, which caches it for the step: the second call, with a
// longer length, returns the same position, as in the original. `bulletInfo.velocity` reads the same cache.
// bulletInfoCustom works out a random angle it never uses, as in the original. Levels 4 and 5 award
// "flamethrower on max".
import { int } from '../../../../../flash/as3';
import { Point } from '../../../../../flash/geom/Point';
import Box2D from '../../../../../vendor/box2dweb/box2d.js';
import type { CharacterActor } from '../../box2dgame/actors/CharacterActor';
import type { Projectile } from '../../box2dgame/actors/Projectile';
import { SoundMessage } from '../../box2dgame/events/SoundMessage';
import { TextMessage } from '../../box2dgame/events/TextMessage';
import { AwardsManager } from '../awards/AwardsManager';
import { ScrapAttackAudio } from '../sound/ScrapAttackAudio';
import type { BulletInfo } from '../utils/BulletInfo';
import { CategoryBits } from '../utils/CategoryBits';
import { FlamethrowerBullet } from './FlamethrowerBullet';
import { UpgradeableGun } from './UpgradeableGun';

const { b2FilterData } = Box2D.Dynamics;

export class Flamethrower extends UpgradeableGun {
  private _lifespanForCurrLevel = NaN;

  private _damagePointsForCurrLevel = NaN;

  constructor(param1: CharacterActor) {
    super(param1);
    this._symbolID = 'Flamethrower';
    this.reloadTime = 9;
    this.ammunitionSpeed = 4;
    this.automaticRepetition = true;
    this.length = 2.2;
    this.ammunition = -1;
    this.position = new Point(-0.726, -2.14);
    this._lifespanForCurrLevel = 1;
    this._damagePointsForCurrLevel = 5;
    this.errorRate = 0.5;
    this._sound = ScrapAttackAudio.FLAMETHROWER_01;
  }

  override upgradeToLevel(param1: number): boolean {
    param1 = int(param1);
    const _loc2_ = super.upgradeToLevel(param1);
    switch (param1) {
      case 1:
        this._maxAmmo = -1;
        break;
      case 2:
        this._ammunitionByLevel[2] = 85;
        this._maxAmmo = this._ammunitionByLevel[2];
        this._maxAmmunitionByLevel[2] = this._maxAmmo;
        break;
      case 3:
        this._ammunitionByLevel[3] = 85;
        this._maxAmmo = this._ammunitionByLevel[3];
        this._maxAmmunitionByLevel[3] = this._maxAmmo;
        break;
      case 4:
      case 5:
        this._owner.world.requestMessage(
          new SoundMessage(SoundMessage.SOUND, 0, ScrapAttackAudio.VOICE_FLAMETHROWER_ON_MAX),
        );
        this._ammunitionByLevel[4] = 85;
        this._maxAmmo = this._ammunitionByLevel[4];
        this._maxAmmunitionByLevel[4] = this._maxAmmo;
        this._owner.world.giveAward(AwardsManager.AWARD_FLAMETHROWER_ON_MAX);
        this._owner.world.requestMessage(new TextMessage(2, 'FLAMETHROWER ON MAX!', ''));
    }
    this.upgradeGunSettingsCurrLevel();
    return _loc2_;
  }

  protected override upgradeGunSettingsCurrLevel(): void {
    this._owner.world.requestSoundEffectStop(this._sound!);
    switch (this._upgradeLevel) {
      case 1:
        this._sound = ScrapAttackAudio.FLAMETHROWER_01;
        this._lifespanForCurrLevel = 1.5;
        this._damagePointsForCurrLevel = 5;
        this.ammunitionSpeed = 4;
        break;
      case 2:
        this._sound = ScrapAttackAudio.FLAMETHROWER_02;
        this._lifespanForCurrLevel = 2.1;
        this._damagePointsForCurrLevel = 9;
        this.ammunitionSpeed = 4.5;
        break;
      case 3:
        this._sound = ScrapAttackAudio.FLAMETHROWER_03;
        this._lifespanForCurrLevel = 2.7;
        this._damagePointsForCurrLevel = 11.5;
        this.ammunitionSpeed = 5;
        break;
      case 4:
        this._sound = ScrapAttackAudio.FLAMETHROWER_04;
        this._lifespanForCurrLevel = 3.4;
        this._damagePointsForCurrLevel = 16;
        this.ammunitionSpeed = 6;
    }
  }

  protected override getNewProjectile(): Projectile {
    const _loc1_ = new b2FilterData();
    _loc1_.categoryBits = CategoryBits.HERO_AMMO;
    _loc1_.maskBits = CategoryBits.ALL - CategoryBits.HERO - CategoryBits.HERO_AMMO - CategoryBits.ENEMY_AMMO;
    const _loc2_: Projectile = new FlamethrowerBullet(
      this._owner.world,
      null,
      null,
      true,
      false,
      null,
      _loc1_,
      null,
      this._upgradeLevel,
    );
    _loc2_.lifeSpan = this._lifespanForCurrLevel;
    _loc2_.damagePoints = this._damagePointsForCurrLevel;
    _loc2_.symbolID = 'FlamethrowerBulletLevel' + this._upgradeLevel;
    return _loc2_;
  }

  protected override perform(): boolean {
    let _loc2_ = this.getNewProjectile();
    _loc2_.setPosition(this.bulletInfoCustom(this.length).position!.clone());
    const _loc1_ = this.bulletInfo.velocity!;
    _loc2_.setLinearVelocity(_loc1_);
    this._owner.world.addActor(_loc2_);
    _loc2_ = this.getNewProjectile();
    _loc2_.setPosition(this.bulletInfoCustom(this.length + 0.1).position!.clone());
    _loc2_.setLinearVelocity(_loc1_);
    _loc2_.lifeSpan = 0.5;
    _loc2_.damagePoints = 5;
    _loc2_.symbolID = '';
    this._owner.world.addActor(_loc2_);
    this.decreaseAmmo();
    return true;
  }

  private bulletInfoCustom(param1: number): BulletInfo {
    if (!this._bulletInfoIsCached) {
      const _loc2_ = this.position.add(this._owner.position);
      const _loc3_ = this.errorRate;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- worked out and never used, as in the original
      const _loc4_ = _loc3_ * (Math.random() - 0.5);
      const _loc5_ = this._target!.x + this.length * _loc3_ * (Math.random() - 0.5);
      const _loc6_ = this._target!.y + this.length * _loc3_ * (Math.random() - 0.5);
      const _loc7_ = new Point(_loc5_ - _loc2_.x, _loc6_ - _loc2_.y);
      let _loc8_ = _loc7_.clone();
      _loc8_.normalize(param1);
      _loc8_ = _loc8_.add(_loc2_);
      const _loc9_ = _loc7_.clone();
      _loc9_.normalize(this.ammunitionSpeed);
      this._bulletInfo.position = _loc8_;
      this._bulletInfo.velocity = _loc9_;
      this._bulletInfo.pivot = _loc2_;
      this._bulletInfoIsCached = true;
    }
    return this._bulletInfo;
  }

  override switchToThisWeapon(): void {
    this._owner.world.requestSoundEffect(ScrapAttackAudio.FLAMETHROWER_PREPARING);
  }

  override startShooting(): void {
    super.startShooting();
    this._owner.world.requestSoundEffect(this._sound!);
  }

  override stopShooting(): void {
    super.stopShooting();
    this._owner.world.requestSoundEffectStop(this._sound!);
  }
}
