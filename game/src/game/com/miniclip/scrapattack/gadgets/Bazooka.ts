// com.miniclip.scrapattack.gadgets.Bazooka
//
// The original sets `_aimCursor` before super(...): pre-super code (trap 20). The rocket handlers are arrow fields
// (trap 3); like the original they act on `_currentRocket`, not on the rocket that sent the event. RoboMe is
// imported for its type only (RoboMe → RoboMeBuilder → Bazooka would close an import cycle), so
// `_owner as RoboMe` is an unchecked cast; the owner is always RoboMe (only RoboMeBuilder makes a Bazooka).
import { int, preSuper } from '../../../../../flash/as3';
import type { MovieClip } from '../../../../../flash/display/MovieClip';
import type { Event } from '../../../../../flash/events/Event';
import { Point } from '../../../../../flash/geom/Point';
import Box2D from '../../../../../vendor/box2dweb/box2d.js';
import type { CharacterActor } from '../../box2dgame/actors/CharacterActor';
import type { Projectile } from '../../box2dgame/actors/Projectile';
import { TextMessage } from '../../box2dgame/events/TextMessage';
import { Explosion } from '../actors/Explosion';
import type { RoboMe } from '../actors/robome/RoboMe';
import { AwardsManager } from '../awards/AwardsManager';
import { ScrapAttackAudio } from '../sound/ScrapAttackAudio';
import { CategoryBits } from '../utils/CategoryBits';
import { Materials } from '../utils/Materials';
import type { BazookaAimCursor } from './BazookaAimCursor';
import { MiniMissileFollowingRocket } from './MiniMissileFollowingRocket';
import { RocketFollowingMouse } from './RocketFollowingMouse';
import { UpgradeableGun } from './UpgradeableGun';

const { b2FilterData } = Box2D.Dynamics;

export class Bazooka extends UpgradeableGun {
  private _currentRocket: RocketFollowingMouse | null = null;

  private _activeRockets: RocketFollowingMouse[];

  private _allowedRotationPerFrameAtMaxSpeed = NaN;

  private _damagePoints = NaN;

  private _aimCursor!: BazookaAimCursor | null;

  constructor(param1: CharacterActor, param2: MovieClip | null, param3: BazookaAimCursor | null) {
    preSuper(new.target, (self) => {
      self._aimCursor = param3;
    });
    super(param1, param2);
    this._symbolID = 'Bazooka';
    this.automaticRepetition = true;
    this.reloadTime = 75;
    this.ammunitionSpeed = 5;
    this.length = 1.7;
    this.ammunition = -1;
    this.position = new Point(-0.55, -3.4);
    this._sound = ScrapAttackAudio.BAZOOKA_MISSILE_FIRED_01;
    this._activeRockets = [];
  }

  protected override getNewProjectile(): Projectile {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- worked out and never read, as in the original
    const _loc1_ = this._target!.subtract(this.bulletInfo.pivot!);
    const _loc2_ = false;
    const _loc3_ = true;
    const _loc4_ = new b2FilterData();
    _loc4_.categoryBits = CategoryBits.HERO_AMMO;
    _loc4_.maskBits = CategoryBits.ALL - CategoryBits.HERO - CategoryBits.HERO_AMMO - CategoryBits.ENEMY_AMMO;
    const _loc5_ = [0, 30, 45, 55, 70];
    const _loc6_ = Number(_loc5_[this._upgradeLevel]);
    const _loc7_ = 1 + (this._upgradeLevel - 1) / 3;
    const _loc8_ = new Explosion(this._owner.world, null, _loc7_, _loc6_, this._owner);
    const rocket = new RocketFollowingMouse(
      this._owner.world,
      null,
      null,
      _loc3_,
      false,
      Materials.ROCKET,
      _loc4_,
      _loc8_,
      this._allowedRotationPerFrameAtMaxSpeed,
      _loc2_,
    );
    this._currentRocket = rocket;
    rocket.symbolID = 'RocketLevel' + String(this._upgradeLevel);
    rocket.target = this._target!.clone();
    rocket.lifeSpan = 10;
    rocket.damagePoints = this._damagePoints;
    rocket.addEventListener(
      RocketFollowingMouse.DESTROYED,
      this.handleRocketFollowingMouseDestroyed,
      false,
      0,
      true,
    );
    rocket.addEventListener(
      RocketFollowingMouse.REACHED_MOUSE,
      this.handleRocketReachedMouse,
      false,
      0,
      true,
    );
    rocket.addEventListener(
      RocketFollowingMouse.FOLLOWING_MOUSE_AGAIN,
      this.handleRocketFollowingMouseAgain,
      false,
      0,
      true,
    );
    if (this._aimCursor) {
      this._aimCursor.currentRocket = rocket;
    }
    this._activeRockets.push(rocket);
    return rocket;
  }

  private handleRocketFollowingMouseAgain = (_param1: Event): void => {
    this._currentRocket!.addEventListener(
      RocketFollowingMouse.REACHED_MOUSE,
      this.handleRocketReachedMouse,
      false,
      0,
      true,
    );
    if (this._aimCursor) {
      this._aimCursor.currentRocket = this._currentRocket;
    }
  };

  private handleRocketReachedMouse = (_param1: Event): void => {
    this._currentRocket!.removeEventListener(
      RocketFollowingMouse.REACHED_MOUSE,
      this.handleRocketReachedMouse,
    );
    if (this._aimCursor) {
      this._aimCursor.currentRocket = null;
    }
  };

  private handleRocketFollowingMouseDestroyed = (_param1: Event): void => {
    const rocket = this._currentRocket!;
    rocket.removeEventListener(RocketFollowingMouse.DESTROYED, this.handleRocketFollowingMouseDestroyed);
    rocket.removeEventListener(RocketFollowingMouse.REACHED_MOUSE, this.handleRocketReachedMouse);
    rocket.removeEventListener(
      RocketFollowingMouse.FOLLOWING_MOUSE_AGAIN,
      this.handleRocketFollowingMouseAgain,
    );
    const _loc2_ = this._activeRockets.indexOf(rocket);
    if (_loc2_ != -1) {
      this._activeRockets.splice(_loc2_, 1);
    }
    if (this._aimCursor) {
      this._aimCursor.currentRocket = null;
    }
  };

  override switchToAnotherWeapon(): void {
    super.switchToAnotherWeapon();
    this._activeRockets.splice(0, this._activeRockets.length);
    this.destroyAimCursor();
  }

  override switchToThisWeapon(): void {
    this.createAimCursor();
    this._owner.world.requestSoundEffect(ScrapAttackAudio.BAZOOKA_PREPARING);
  }

  protected override onStep(): void {
    super.onStep();
    this.updateAimCuror();
    for (const _loc1_ of this._activeRockets) {
      _loc1_.target = this._target;
    }
  }

  private updateAimCuror(): void {
    if (this._aimCursor) {
      this._aimCursor.target = this._target;
      if (this._ready || this._cnt >= this._reloadTime) {
        this._aimCursor.reloadTimePercent = 100;
      } else {
        this._aimCursor.reloadTimePercent = Math.round((this._cnt / this._reloadTime) * 100);
      }
      this._aimCursor.step(0);
    }
  }

  private createAimCursor(): void {
    if ((this._owner as RoboMe).weapon == this) {
      this.updateAimCuror();
      this._owner.world.addActor(this._aimCursor!);
    }
  }

  private destroyAimCursor(): void {
    if (this._aimCursor) {
      this._owner.world.removeActor(this._aimCursor);
    }
  }

  protected getMiniMissileFollowingRocket(
    param1: Projectile,
    param2 = 0,
    param3 = 1,
    param4 = true,
  ): MiniMissileFollowingRocket {
    const _loc5_ = true;
    const _loc6_ = new b2FilterData();
    _loc6_.categoryBits = CategoryBits.HERO_AMMO;
    _loc6_.maskBits = CategoryBits.ALL - CategoryBits.HERO - CategoryBits.HERO_AMMO - CategoryBits.ENEMY_AMMO;
    const _loc7_ = new MiniMissileFollowingRocket(
      this._owner.world,
      param1.position,
      null,
      _loc5_,
      false,
      Materials.ROCKET,
      _loc6_,
      null,
      param2,
      param3,
      param1,
      param4,
    );
    _loc7_.symbolID = 'MiniMissile';
    _loc7_.lifeSpan = 10;
    _loc7_.damagePoints = 10;
    return _loc7_;
  }

  override upgradeToLevel(param1: number): boolean {
    param1 = int(param1);
    const _loc2_ = super.upgradeToLevel(param1);
    switch (param1) {
      case 1:
        this._maxAmmo = -1;
        break;
      case 2:
        this._ammunitionByLevel[2] += 5;
        this._maxAmmo = this._ammunitionByLevel[2];
        this._maxAmmunitionByLevel[2] = this._maxAmmo;
        break;
      case 3:
        this._ammunitionByLevel[3] += 5;
        this._maxAmmo = this._ammunitionByLevel[3];
        this._maxAmmunitionByLevel[3] = this._maxAmmo;
        break;
      case 4:
      case 5:
        this._ammunitionByLevel[4] += 5;
        this._maxAmmo = this._ammunitionByLevel[4];
        this._maxAmmunitionByLevel[4] = this._maxAmmo;
        this._owner.world.giveAward(AwardsManager.AWARD_BAZOOKA_ON_MAX);
        this._owner.world.requestMessage(new TextMessage(2, 'BAZOOKA ON MAX!', ''));
    }
    this.upgradeGunSettingsCurrLevel();
    return _loc2_;
  }

  protected override upgradeGunSettingsCurrLevel(): void {
    switch (this._upgradeLevel) {
      case 1:
        this._sound = ScrapAttackAudio.BAZOOKA_MISSILE_FIRED_01;
        this.ammunitionSpeed = 5;
        this._allowedRotationPerFrameAtMaxSpeed = 0.06;
        this._damagePoints = 10;
        break;
      case 2:
        this._sound = ScrapAttackAudio.BAZOOKA_MISSILE_FIRED_02;
        this.ammunitionSpeed = 5;
        this._allowedRotationPerFrameAtMaxSpeed = 0.06;
        this._damagePoints = 15;
        break;
      case 3:
        this._sound = ScrapAttackAudio.BAZOOKA_MISSILE_FIRED_03;
        this.ammunitionSpeed = 5;
        this._allowedRotationPerFrameAtMaxSpeed = 0.03;
        this._damagePoints = 20;
        break;
      case 4:
        this._sound = ScrapAttackAudio.BAZOOKA_MISSILE_FIRED_04;
        this.ammunitionSpeed = 5;
        this._allowedRotationPerFrameAtMaxSpeed = 0.03;
        this._damagePoints = 25;
    }
  }

  protected override fire(): void {
    let _loc2_ = false;
    let _loc3_ = NaN;
    let _loc4_: MiniMissileFollowingRocket | null = null;
    let _loc5_: MiniMissileFollowingRocket | null = null;
    const _loc1_ = this.getNewProjectile();
    _loc1_.setPosition(this.bulletInfo.position!);
    _loc1_.setLinearVelocity(this.bulletInfo.velocity!);
    this._owner.world.addActor(_loc1_);
    if (this._upgradeLevel > 2) {
      _loc2_ = this._upgradeLevel == 4 ? true : false;
      _loc3_ = 2;
      _loc4_ = this.getMiniMissileFollowingRocket(_loc1_, 0, _loc3_, _loc2_);
      _loc5_ = this.getMiniMissileFollowingRocket(_loc1_, Math.PI, _loc3_, _loc2_);
      this._owner.world.addActor(_loc4_);
      this._owner.world.addActor(_loc5_);
      this._currentRocket!.miniMissile1 = _loc4_;
      this._currentRocket!.miniMissile2 = _loc5_;
    }
    this._owner.world.requestSoundEffect(this._sound!);
    this._nozzle!.visible = true;
    this._nozzle!.gotoAndPlay(0);
  }
}
