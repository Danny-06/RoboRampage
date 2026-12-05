// com.miniclip.scrapattack.gadgets.Gun
//
// The original sets _nozzle before super(...); BaseWeapon's constructor calls nothing overridden, but the order is
// kept with preSuper, as the family's root expects (trap 20). The other initialisers stay on the fields.
import { preSuper } from '../../../../../flash/as3';
import type { MovieClip } from '../../../../../flash/display/MovieClip';
import { Point } from '../../../../../flash/geom/Point';
import type { CharacterActor } from '../../box2dgame/actors/CharacterActor';
import type { Projectile } from '../../box2dgame/actors/Projectile';
import { BaseWeapon } from '../../box2dgame/gadgets/BaseWeapon';
import { ScrapAttackAudio } from '../sound/ScrapAttackAudio';
import { BulletInfo } from '../utils/BulletInfo';

export class Gun extends BaseWeapon {
  protected _projectilePrototype: Projectile | null = null;

  protected _symbolID = '';

  protected _angle = 0;

  protected _bulletInfo: BulletInfo = new BulletInfo();

  protected _bulletInfoIsCached = false;

  errorRate = 0.1;

  protected _sound: string | null = null;

  protected _nozzle!: MovieClip | null;

  constructor(param1: CharacterActor, param2: MovieClip | null = null) {
    preSuper(new.target, (self) => {
      self._nozzle = param2;
    });
    super(param1);
    this._sound = ScrapAttackAudio.ENEMY_CHAIN_GUN_ROUND;
  }

  protected override onStep(): void {
    this._bulletInfoIsCached = false;
  }

  protected override perform(): boolean {
    this.fire();
    this.decreaseAmmo();
    return true;
  }

  protected decreaseAmmo(): void {
    if (this.ammunition != -1) {
      const _loc2_ = this.ammunition - 1;
      this.ammunition = _loc2_;
    }
  }

  protected fire(): void {
    const _loc1_ = this.getNewProjectile();
    _loc1_.setPosition(this.bulletInfo.position!);
    _loc1_.setLinearVelocity(this.bulletInfo.velocity!);
    this._owner.world.addActor(_loc1_);
    this._owner.world.requestSoundEffect(this._sound!);
  }

  protected rotateBulletSpeedVector(param1: Point, param2: number): Point {
    const _loc3_ = param2 * (Math.PI / 180);
    const _loc4_ = param1.x * Math.cos(_loc3_) - param1.y * Math.sin(_loc3_);
    const _loc5_ = param1.x * Math.sin(_loc3_) + param1.y * Math.cos(_loc3_);
    return new Point(_loc4_, _loc5_);
  }

  protected override getNewProjectile(): Projectile {
    return this._projectilePrototype!.clone();
  }

  get projectilePrototype(): Projectile | null {
    return this._projectilePrototype;
  }

  set projectilePrototype(param1: Projectile | null) {
    this._projectilePrototype = param1;
  }

  get symbolID(): string {
    return this._symbolID;
  }

  get angle(): number {
    return this._angle;
  }

  set angle(param1: number) {
    this._angle = param1;
    this._angle %= Math.PI * 2;
  }

  get bulletInfo(): BulletInfo {
    let _loc1_: Point;
    let _loc2_: Point;
    let _loc3_: Point;
    let _loc4_: Point;
    if (!this._bulletInfoIsCached) {
      _loc1_ = this.position.add(this._owner.position);
      _loc2_ = new Point(this._target!.x - _loc1_.x, this._target!.y - _loc1_.y);
      _loc3_ = _loc2_.clone();
      _loc3_.normalize(this.length);
      _loc3_ = _loc3_.add(_loc1_);
      _loc4_ = _loc2_.clone();
      _loc4_.normalize(this.ammunitionSpeed);
      _loc4_.x += 0.1 * this.ammunitionSpeed * (Math.random() - 0.5) * this.errorRate;
      _loc4_.y += 0.1 * this.ammunitionSpeed * (Math.random() - 0.5) * this.errorRate;
      this._bulletInfo.position = _loc3_;
      this._bulletInfo.velocity = _loc4_;
      this._bulletInfo.pivot = _loc1_;
      this._bulletInfoIsCached = true;
    }
    return this._bulletInfo;
  }

  get nozzle(): MovieClip | null {
    return this._nozzle;
  }
}
