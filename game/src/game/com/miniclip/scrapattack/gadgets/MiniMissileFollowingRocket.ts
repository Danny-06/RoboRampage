// com.miniclip.scrapattack.gadgets.MiniMissileFollowingRocket
//
// The original sets `_actorToFollow` before super(...): pre-super code (trap 20); nothing in the base constructors
// reads the other fields, so their initialisers stay on the fields. The original passes its own eighth argument
// (an explosion) nowhere: Rocket makes its default one. `_initialAngle` and `_velocityScalar`'s growth are kept
// though the position never uses them, as in the original.
import { preSuper } from '../../../../../flash/as3';
import { Point } from '../../../../../flash/geom/Point';
import Box2D from '../../../../../vendor/box2dweb/box2d.js';
import type { Projectile } from '../../box2dgame/actors/Projectile';
import type { Material } from '../../box2dgame/types/Material';
import type { World } from '../../box2dgame/World';
import type { Explosion } from '../actors/Explosion';
import { Rocket } from './Rocket';

const { b2Vec2 } = Box2D.Common.Math;

export class MiniMissileFollowingRocket extends Rocket {
  private _currPosInWave = NaN;

  private _separationFromMissile = 0.2;

  private _initialAngle = NaN;

  private _velocityScalar = NaN;

  private _posInWaveIncrement = NaN;

  private _actorToFollow!: Projectile | null;

  private _explosionAlreadyTriggered = false;

  private _rotateInHelixMovement = false;

  constructor(
    param1: World | null,
    param2: Point | null = null,
    param3: Point | null = null,
    param4 = true,
    param5 = false,
    param6: Material | null = null,
    param7: Box2D.Dynamics.b2FilterData | null = null,
    _param8: Explosion | null = null,
    param9 = 0,
    param10 = 0.1,
    param11: Projectile | null = null,
    param12 = true,
  ) {
    preSuper(new.target, (self) => {
      self._actorToFollow = param11;
    });
    super(param1, param2, param3, param4, param5, param6, param7);
    this._currPosInWave = param9;
    this._initialAngle = Math.atan2(this._initialVelocity.y, this._initialVelocity.x);
    if (param3) {
      this._velocityScalar = param3.length / 40;
    } else {
      this._velocityScalar = 1;
    }
    this._posInWaveIncrement = 0.05;
    this._separationFromMissile = param10;
    this._rotateInHelixMovement = param12;
  }

  override step(param1: number): void {
    let _loc2_ = NaN;
    let _loc3_ = NaN;
    let _loc4_ = NaN;
    let _loc5_ = NaN;
    let _loc6_: Point | null = null;
    let _loc7_: Box2D.Common.Math.b2Vec2 | null = null;
    let _loc8_ = NaN;
    let _loc9_ = NaN;
    let _loc10_ = NaN;
    let _loc11_ = NaN;
    let _loc12_ = NaN;
    if (this._lifeSpan > 0 && this._elapsed > this._lifeSpan) {
      this.onTerminate();
    }
    this._elapsed += param1;
    this._kinematicsIsCached = true;
    if (this._bodies[0]) {
      const followed = this._actorToFollow!;
      _loc2_ = Math.atan2(followed.linearVelocity.y, followed.linearVelocity.x);
      _loc3_ = _loc2_ - Math.PI / 2;
      _loc4_ = Math.sin(_loc3_);
      _loc5_ = Math.cos(_loc3_);
      _loc6_ = new Point(_loc5_, _loc4_);
      _loc6_.normalize(Math.sin(this._currPosInWave) * this._separationFromMissile);
      _loc7_ = new b2Vec2(followed.position.x + _loc6_.x, followed.position.y + _loc6_.y);
      this._bodies[0].SetPosition(_loc7_);
      this._kinematics.position.x = _loc7_.x;
      this._kinematics.position.y = _loc7_.y;
      if (this._rotateInHelixMovement) {
        _loc9_ = Math.sin(this._currPosInWave - Math.PI / 2) / 4;
        _loc10_ = _loc2_ + _loc9_;
        _loc11_ = Math.sin(_loc10_);
        _loc12_ = Math.cos(_loc10_);
        this._kinematics.linearVelocity.x = _loc12_;
        this._kinematics.linearVelocity.y = _loc11_;
      } else {
        this._kinematics.linearVelocity.x = followed.linearVelocity.x;
        this._kinematics.linearVelocity.y = followed.linearVelocity.y;
      }
      _loc8_ = 30;
      if (this._velocityScalar < _loc8_) {
        this._velocityScalar *= 1.04;
        this._posInWaveIncrement *= 1.01;
      }
      this._currPosInWave += this._posInWaveIncrement;
    }
  }

  explodeAlongWithFollowed(): void {
    this.onExplode();
    super.onTerminate();
  }

  protected override onExplode(): void {
    if (this._explosionAlreadyTriggered == false) {
      this._explosionAlreadyTriggered = true;
      super.onExplode();
    }
  }
}
