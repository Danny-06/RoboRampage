// com.miniclip.scrapattack.gadgets.MachineGun
import { int } from '../../../../../flash/as3';
import type { MovieClip } from '../../../../../flash/display/MovieClip';
import { Point } from '../../../../../flash/geom/Point';
import Box2D from '../../../../../vendor/box2dweb/box2d.js';
import type { Projectile } from '../../box2dgame/actors/Projectile';
import { TextMessage } from '../../box2dgame/events/TextMessage';
import type { RoboMe } from '../actors/robome/RoboMe';
import { AwardsManager } from '../awards/AwardsManager';
import { ScrapAttackAudio } from '../sound/ScrapAttackAudio';
import { CategoryBits } from '../utils/CategoryBits';
import { Bullet } from './Bullet';
import { UpgradeableGun } from './UpgradeableGun';

const { b2FilterData } = Box2D.Dynamics;

export class MachineGun extends UpgradeableGun {
  private _damagePoints = NaN;

  constructor(param1: RoboMe, param2: MovieClip | null) {
    super(param1, param2);
    this._nozzle!.visible = false;
    this._symbolID = 'MachineGun';
    this.automaticRepetition = true;
    this.length = 2.376;
    this.ammunition = -1;
    this.position = new Point(-0.828, -1.75);
    this._sound = ScrapAttackAudio.ROBO_ME_CHAIN_GUN_ROUND_01;
  }

  override upgradeToLevel(param1: number): boolean {
    param1 = int(param1);
    const _loc2_ = super.upgradeToLevel(param1);
    switch (param1) {
      case 1:
        this._maxAmmo = -1;
        break;
      case 2:
        this._ammunitionByLevel[2] += 100;
        this._maxAmmo = this._ammunitionByLevel[2];
        this._maxAmmunitionByLevel[2] = this._maxAmmo;
        break;
      case 3:
        this._ammunitionByLevel[3] += 120;
        this._maxAmmo = this._ammunitionByLevel[3];
        this._maxAmmunitionByLevel[3] = this._maxAmmo;
        break;
      case 4:
      case 5:
        this._ammunitionByLevel[4] += 120;
        this._maxAmmo = this._ammunitionByLevel[4];
        this._maxAmmunitionByLevel[4] = this._maxAmmo;
        this._owner.world.giveAward(AwardsManager.AWARD_MINIGUN_ON_MAX);
        this._owner.world.requestMessage(new TextMessage(2, 'MINIGUN ON MAX!', ''));
    }
    this.upgradeGunSettingsCurrLevel();
    return _loc2_;
  }

  protected override upgradeGunSettingsCurrLevel(): void {
    switch (this._upgradeLevel) {
      case 1:
        this._damagePoints = 5;
        this.errorRate = 1;
        this.reloadTime = 7;
        this.ammunitionSpeed = 12;
        this._sound = ScrapAttackAudio.ROBO_ME_CHAIN_GUN_ROUND_01;
        break;
      case 2:
        this._damagePoints = 7;
        this.errorRate = 1;
        this.reloadTime = 6;
        this.ammunitionSpeed = 12;
        this._sound = ScrapAttackAudio.ROBO_ME_CHAIN_GUN_ROUND_02;
        break;
      case 3:
        this._damagePoints = 8;
        this.errorRate = 1;
        this.reloadTime = 5;
        this.ammunitionSpeed = 12;
        this._sound = ScrapAttackAudio.ROBO_ME_CHAIN_GUN_ROUND_03;
        break;
      case 4:
        this._damagePoints = 10;
        this.errorRate = 1;
        this.reloadTime = 4;
        this.ammunitionSpeed = 12;
        this._sound = ScrapAttackAudio.ROBO_ME_CHAIN_GUN_ROUND_04;
    }
  }

  override stopShooting(): void {
    super.stopShooting();
    if (this._nozzle) {
      this._nozzle.visible = false;
    }
  }

  protected override getNewProjectile(): Projectile {
    const _loc1_ = new b2FilterData();
    _loc1_.categoryBits = CategoryBits.HERO_AMMO;
    _loc1_.maskBits = CategoryBits.ALL - CategoryBits.HERO - CategoryBits.HERO_AMMO - CategoryBits.ENEMY_AMMO;
    const _loc2_: Projectile = new Bullet(this._owner.world, null, null, true, false, null, _loc1_);
    _loc2_.damagePoints = this._damagePoints;
    _loc2_.symbolID = 'MachineGunBulletLevel' + this._upgradeLevel;
    return _loc2_;
  }

  protected override fire(): void {
    super.fire();
    this.fireInvisibleBullet();
    this._nozzle!.visible = true;
  }

  protected fireInvisibleBullet(): void {
    const _loc1_ = this.getNewProjectile();
    const _loc2_ = new Point();
    _loc2_.x = (this.bulletInfo.position!.x + this.bulletInfo.pivot!.x) / 2;
    _loc2_.y = (this.bulletInfo.position!.y + this.bulletInfo.pivot!.y) / 2;
    _loc1_.setPosition(_loc2_);
    _loc1_.setLinearVelocity(new Point(0, 0));
    _loc1_.lifeSpan = 1;
    _loc1_.symbolID = '';
    this._owner.world.addActor(_loc1_);
  }

  override switchToThisWeapon(): void {
    this._owner.world.requestSoundEffect(ScrapAttackAudio.ROBO_ME_CHAIN_GUN_PREPARING);
  }
}
