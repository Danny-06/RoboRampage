// com.miniclip.scrapattack.actors.BonusActor
//
// Fields set before super(...) and the field initialisers run in preSuper (trap 20). The original's private
// `_radius` is a field of its own beside BallActor's private `_radius` (see Explosion): `bonusActor_radius` here.
import { preSuper } from '../../../../../flash/as3';
import { Point } from '../../../../../flash/geom/Point';
import Box2D from '../../../../../vendor/box2dweb/box2d.js';
import { BallActor } from '../../box2dgame/actors/BallActor';
import type { ContactNotification } from '../../box2dgame/types/ContactNotification';
import { Material } from '../../box2dgame/types/Material';
import type { TerrainActor } from '../../terraingame/actors/TerrainActor';
import type { BonusCommand } from '../bonus/BonusCommand';
import { CategoryBits } from '../utils/CategoryBits';
import { RoboMe } from './robome/RoboMe';

const { b2Body } = Box2D.Dynamics;

export class BonusActor extends BallActor {
  private _elapsed!: number;

  private _lifeSpan!: number;

  private bonusActor_radius!: number;

  private _terrain!: TerrainActor;

  private _command!: BonusCommand;

  private _altitude!: number;

  constructor(
    param1: TerrainActor,
    param2: BonusCommand,
    param3: Point,
    param4 = 1,
    param5 = -1,
    param6 = '',
    param7 = -1,
  ) {
    preSuper(new.target, (self) => {
      self._elapsed = 0;
      self._lifeSpan = 0;
      self.bonusActor_radius = 0;
      self._command = param2;
      self._terrain = param1;
      self.bonusActor_radius = param4;
      self._lifeSpan = param7;
      self._altitude = param5;
    });
    const _loc8_ = new Material(0, 0, 0);
    super(param1.world, param3, param4, _loc8_);
    this.symbolID = param6;
    this._health = -1;
  }

  override step(param1: number): void {
    super.step(param1);
    const _loc2_ = this._terrain.surface.getElevationAt(this.position.x);
    const _loc3_ = this.position.y - this._altitude - _loc2_;
    if (Math.abs(_loc3_) > 0.1) {
      this.setLinearVelocity(new Point(0, -_loc3_ / 1));
    }
    if (this._elapsed >= this._lifeSpan && this._lifeSpan != -1) {
      this._world.destroyActor(this);
    }
    this._elapsed += param1;
  }

  protected override onCollision(param1: ContactNotification): void {
    if (param1.actorB instanceof RoboMe && this.active) {
      this._command.execute();
      this._world.destroyActor(this);
      this.active = false;
    }
  }

  protected override createBodies(param1: Box2D.Dynamics.b2FilterData): void {
    super.createBodies(param1);
    this._bodies[0].SetType(b2Body.b2_kinematicBody);
    const _loc2_ = this._bodies[0].GetFixtureList();
    param1 = _loc2_.GetFilterData();
    param1.maskBits = CategoryBits.HERO;
    _loc2_.SetFilterData(param1);
    _loc2_.SetSensor(true);
  }

  get radius(): number {
    return this.bonusActor_radius;
  }

  get elapsed(): number {
    return this._elapsed;
  }

  get lifeSpan(): number {
    return this._lifeSpan;
  }
}
