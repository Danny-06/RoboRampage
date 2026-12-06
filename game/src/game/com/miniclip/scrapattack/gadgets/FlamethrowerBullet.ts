// com.miniclip.scrapattack.gadgets.FlamethrowerBullet
//
// Overrides createBodies, which BaseActor's constructor calls; it reads no field of this class. `_explosion` is
// declared and never used, and `_lastCollisionRadiusUpdate` is set and never read, as in the original. clone()
// does not pass the life span on, like Projectile's: a clone has none. onCollision is empty: the flame does its
// damage through the robot it touches (BaseRobot.onCollision).
import { uint } from '../../../../../flash/as3';
import type { Point } from '../../../../../flash/geom/Point';
import type Box2D from '../../../../../vendor/box2dweb/box2d.js';
import { Projectile } from '../../box2dgame/actors/Projectile';
import type { ContactNotification } from '../../box2dgame/types/ContactNotification';
import type { Material } from '../../box2dgame/types/Material';
import type { World } from '../../box2dgame/World';
import type { Explosion } from '../actors/Explosion';

export class FlamethrowerBullet extends Projectile {
  private _explosion!: Explosion | null;

  private _lastCollisionRadiusUpdate!: number;

  constructor(
    param1: World | null,
    param2: Point | null = null,
    param3: Point | null = null,
    param4 = true,
    param5 = false,
    param6: Material | null = null,
    param7: Box2D.Dynamics.b2FilterData | null = null,
    _param8: Explosion | null = null,
    param9 = 1,
  ) {
    super(param1, param2, param3, param4, param5, param6, param7, 0.3 + uint(param9) / 20);
    this.damagePoints = 0;
    this._lastCollisionRadiusUpdate = 0;
  }

  protected override createBodies(param1: Box2D.Dynamics.b2FilterData): void {
    super.createBodies(param1);
    const _loc2_ = this._bodies[0].GetFixtureList();
    _loc2_.SetSensor(true);
  }

  override step(param1: number): void {
    let _loc2_ = NaN;
    let _loc3_ = NaN;
    let _loc4_: Box2D.Common.Math.b2Vec2 | null = null;
    super.step(param1);
    if (this._bodies[0]) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- set and never read, as in the original
      _loc2_ = 20;
      _loc3_ = 3.8;
      _loc4_ = this._bodies[0].GetLinearVelocity();
      if (_loc4_.Length() > _loc3_) {
        _loc4_.Multiply(0.93);
        this._bodies[0].SetLinearVelocity(_loc4_);
      }
    }
  }

  override clone(): Projectile {
    const _loc1_: Projectile = new FlamethrowerBullet(
      this._world,
      this.position,
      this.linearVelocity,
      this.compensateGravity,
      this.ricochet,
      this._material,
      this._filterData,
    );
    _loc1_.damagePoints = this.damagePoints;
    _loc1_.symbolID = this.symbolID;
    return _loc1_;
  }

  protected override onCollision(_param1: ContactNotification): void {}
}
