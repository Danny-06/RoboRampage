// com.miniclip.scrapattack.gadgets.RocketFollowingMouse
//
// `target`, `miniMissile1` and `miniMissile2` are write-only, as in the original. step replaces Projectile's
// entirely (no super call), as the original does.
import { Event } from '../../../../../flash/events/Event';
import { Point } from '../../../../../flash/geom/Point';
import Box2D from '../../../../../vendor/box2dweb/box2d.js';
import type { Material } from '../../box2dgame/types/Material';
import { BodyUtils } from '../../box2dgame/utils/BodyUtils';
import type { World } from '../../box2dgame/World';
import type { Explosion } from '../actors/Explosion';
import type { MiniMissileFollowingRocket } from './MiniMissileFollowingRocket';
import { Rocket } from './Rocket';

const { b2Vec2 } = Box2D.Common.Math;

export class RocketFollowingMouse extends Rocket {
  static readonly DESTROYED = 'destroyed';

  static readonly REACHED_MOUSE = 'reachedMouse';

  static readonly FOLLOWING_MOUSE_AGAIN = 'followingMouseAgain';

  private _target: Point | null = null;

  private _velocityScalar = NaN;

  private _reachedMouse = false;

  private _allowedRotationPerFrame = NaN;

  private _miniMissile1: MiniMissileFollowingRocket | null = null;

  private _miniMissile2: MiniMissileFollowingRocket | null = null;

  constructor(
    param1: World | null,
    param2: Point | null = null,
    param3: Point | null = null,
    param4 = true,
    param5 = false,
    param6: Material | null = null,
    param7: Box2D.Dynamics.b2FilterData | null = null,
    param8: Explosion | null = null,
    param9 = 0.06,
    param10 = false,
  ) {
    super(param1, param2, param3, param4, param5, param6, param7, param8);
    if (param3) {
      this._velocityScalar = param3.length;
    } else {
      this._velocityScalar = 1;
    }
    this._allowedRotationPerFrame = param9;
    this._reachedMouse = param10;
  }

  static radAngleDifference(param1: number): number {
    let _loc2_ = param1;
    if (_loc2_ >= Math.PI) {
      _loc2_ -= 2 * Math.PI;
    } else if (_loc2_ < -Math.PI) {
      _loc2_ += 2 * Math.PI;
    }
    return _loc2_;
  }

  override step(param1: number): void {
    let _loc2_: BodyUtils | null = null;
    let _loc3_: Box2D.Common.Math.b2Vec2 | null = null;
    let _loc4_: Point | null = null;
    let _loc5_: Box2D.Common.Math.b2Vec2 | null = null;
    let _loc6_ = NaN;
    let _loc7_ = NaN;
    let _loc8_ = NaN;
    if (this._lifeSpan > 0 && this._elapsed > this._lifeSpan) {
      this.onTerminate();
    }
    this._elapsed += param1;
    this._kinematicsIsCached = true;
    if (this._bodies[0]) {
      _loc2_ = new BodyUtils();
      _loc2_.compensateGravity(this._bodies[0], param1);
      _loc3_ = this._bodies[0].GetLinearVelocity();
      _loc4_ = new Point(this._target!.x - this.position.x, this._target!.y - this.position.y);
      if (this._reachedMouse) {
        _loc5_ = new b2Vec2(this.position.x + _loc3_.x * param1, this.position.y + _loc3_.y * param1);
        this._kinematics.linearVelocity.x = _loc3_.x;
        this._kinematics.linearVelocity.y = _loc3_.y;
        if (_loc4_.length > 2) {
          this._reachedMouse = false;
          this.dispatchEvent(new Event(RocketFollowingMouse.FOLLOWING_MOUSE_AGAIN));
        }
      } else {
        _loc6_ = Math.atan2(_loc4_.y, _loc4_.x);
        _loc7_ = Math.atan2(_loc3_.y, _loc3_.x);
        _loc8_ = RocketFollowingMouse.radAngleDifference(_loc6_ - _loc7_);
        if (_loc4_.length < 1) {
          this._reachedMouse = true;
          this.dispatchEvent(new Event(RocketFollowingMouse.REACHED_MOUSE));
        }
        if (Math.abs(_loc8_) > this._allowedRotationPerFrame) {
          if (_loc8_ > 0) {
            _loc7_ += this._allowedRotationPerFrame;
          } else {
            _loc7_ -= this._allowedRotationPerFrame;
          }
          _loc4_.x = Math.cos(_loc7_);
          _loc4_.y = Math.sin(_loc7_);
          _loc4_.normalize(this._velocityScalar);
          _loc3_ = new b2Vec2(_loc4_.x, _loc4_.y);
        } else {
          _loc4_.normalize(this._velocityScalar);
          _loc3_ = new b2Vec2(_loc4_.x, _loc4_.y);
        }
        _loc5_ = new b2Vec2(this.position.x + _loc4_.x * param1, this.position.y + _loc4_.y * param1);
        this._kinematics.angle = (_loc6_ * 180) / Math.PI + 90;
      }
      this._bodies[0].SetLinearVelocity(_loc3_);
      this._bodies[0].SetPosition(_loc5_);
      this._kinematics.linearVelocity.x = _loc3_.x;
      this._kinematics.linearVelocity.y = _loc3_.y;
      this._kinematics.position.x = _loc5_.x;
      this._kinematics.position.y = _loc5_.y;
    }
  }

  protected override onTerminate(): void {
    if (this._exploded == false) {
      this.onExplode();
    }
    super.onTerminate();
  }

  protected override onExplode(): void {
    this.dispatchEvent(new Event(RocketFollowingMouse.DESTROYED));
    super.onExplode();
    if (this._miniMissile1) {
      this._miniMissile1.explodeAlongWithFollowed();
    }
    if (this._miniMissile2) {
      this._miniMissile2.explodeAlongWithFollowed();
    }
  }

  override setLinearVelocity(param1: Point): void {
    super.setLinearVelocity(param1);
    this._velocityScalar = this._initialVelocity.length;
  }

  set target(param1: Point | null) {
    this._target = param1;
  }

  set miniMissile1(param1: MiniMissileFollowingRocket | null) {
    this._miniMissile1 = param1;
  }

  set miniMissile2(param1: MiniMissileFollowingRocket | null) {
    this._miniMissile2 = param1;
  }

  get reachedMouse(): boolean {
    return this._reachedMouse;
  }
}
