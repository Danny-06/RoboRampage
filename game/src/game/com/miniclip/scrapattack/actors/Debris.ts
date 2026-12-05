// com.miniclip.scrapattack.actors.Debris
//
// createBodies runs during BaseActor's constructor and reads the initial state the original sets before
// super(...): those statements and the field initialisers run in preSuper (trap 20). Implements
// TerrainAwareActor, which TerrainActor tests with `is`.
import { implement, int, preSuper } from '../../../../../flash/as3';
import type { Point } from '../../../../../flash/geom/Point';
import Box2D from '../../../../../vendor/box2dweb/box2d.js';
import { BaseActor } from '../../box2dgame/actors/BaseActor';
import { BodyTypes } from '../../box2dgame/types/BodyTypes';
import type { World } from '../../box2dgame/World';
import { TerrainActor } from '../../terraingame/actors/TerrainActor';
import { TerrainAwareActor } from '../../terraingame/actors/TerrainAwareActor';
import { CategoryBits } from '../utils/CategoryBits';

const { b2BodyDef } = Box2D.Dynamics;

type b2Body = Box2D.Dynamics.b2Body;
type b2Fixture = Box2D.Dynamics.b2Fixture;
type b2FixtureDef = Box2D.Dynamics.b2FixtureDef;

export class Debris extends BaseActor implements TerrainAwareActor {
  private static instanceCount = 0;

  private _terrain!: TerrainActor;

  private _fixtureDefinitions!: b2FixtureDef[];

  private _initialVelocity!: Point;

  private _initialPosition!: Point;

  private _initialAngularSpeed!: number;

  private _prevPosition!: Point | null;

  private _damagePoints!: number;

  private _frmcnt!: number;

  private _id!: number;

  private _speedThreshold!: number;

  private _minLifeSpan!: number;

  constructor(
    param1: string,
    param2: World,
    param3: TerrainActor,
    param4: b2FixtureDef[],
    param5: Point,
    param6: Point,
    param7: number,
    param8 = 0,
    param9 = 10,
    param10 = 1,
  ) {
    preSuper(new.target, (self) => {
      self._prevPosition = null;
      self._frmcnt = 0;
      self._id = 0;
      self._speedThreshold = param10;
      self._minLifeSpan = param9;
      self._terrain = param3;
      self._initialPosition = param5.clone();
      self._initialVelocity = param6.clone();
      self._initialAngularSpeed = param7;
      self._fixtureDefinitions = param4;
      self._damagePoints = param8;
    });
    super(param2, null);
    this.symbolID = param1;
    this._health = 0;
    this._id = Debris.instanceCount;
    const _loc12_ = int(Debris.instanceCount + 1);
    Debris.instanceCount = _loc12_;
  }

  protected override createBodies(_param1: Box2D.Dynamics.b2FilterData): void {
    const _loc2_ = new b2BodyDef();
    _loc2_.type = BodyTypes.DYNAMIC;
    _loc2_.linearVelocity = this.point2b2Vect2(this._initialVelocity);
    _loc2_.angularVelocity = this._initialAngularSpeed;
    _loc2_.position.Set(this._initialPosition.x, this._initialPosition.y);
    _loc2_.linearVelocity.Set(this._initialVelocity.x, this._initialVelocity.y);
    const _loc3_ = this._world.world!.CreateBody(_loc2_);
    this.createFixtures(_loc3_, this._fixtureDefinitions);
    this.addBody(_loc3_);
  }

  override step(param1: number): void {
    super.step(param1);
    ++this._frmcnt;
    if (this._frmcnt > this._minLifeSpan) {
      this._frmcnt = 0;
      if (this.isSleeping() || this.isResting() || this.isFalling()) {
        this.mergeWithTerrain();
      }
    }
  }

  private mergeWithTerrain(): void {
    const _loc1_ = this._terrain.mergeFixtures(this.getMergingFixtures());
    if (_loc1_) {
      this._world.destroyActor(this);
    }
  }

  private createFixtures(param1: b2Body, param2: b2FixtureDef[]): void {
    let _loc5_: b2FixtureDef;
    const _loc3_ = param2.length;
    let _loc4_ = 0;
    while (_loc4_ < _loc3_) {
      _loc5_ = param2[_loc4_];
      _loc5_.filter.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.DEBRIS;
      _loc5_.filter.categoryBits = CategoryBits.DEBRIS;
      param1.CreateFixture(_loc5_);
      _loc4_++;
    }
  }

  private isSleeping(): boolean {
    let _loc4_: b2Body;
    let _loc1_ = true;
    const _loc2_ = this._bodies.length;
    let _loc3_ = 0;
    while (_loc3_ < _loc2_) {
      _loc4_ = this._bodies[_loc3_];
      if (_loc4_.IsAwake()) {
        _loc1_ = false;
      }
      _loc3_++;
    }
    return _loc1_;
  }

  private isResting(): boolean {
    let _loc3_: b2Body;
    let _loc4_: Box2D.Dynamics.Contacts.b2ContactEdge | null;
    let _loc5_ = NaN;
    let _loc1_ = false;
    const _loc2_ = this.position;
    if (this._prevPosition) {
      if (this.linearVelocity.length < this._speedThreshold) {
        _loc3_ = this._bodies[0];
        _loc4_ = _loc3_.GetContactList();
        while (_loc4_) {
          if (_loc4_.other.GetUserData() instanceof TerrainActor) {
            _loc5_ =
              this._terrain.surface.getElevationAt(this.position.x - this._terrain.position.x) +
              this._terrain.position.y;
            _loc1_ = this.position.y > _loc5_ - 3;
            break;
          }
          _loc4_ = _loc4_.next;
        }
      }
    }
    this._prevPosition = _loc2_.clone();
    return _loc1_;
  }

  private isFalling(): boolean {
    const _loc1_ =
      this._terrain.surface.getElevationAt(this.position.x - this._terrain.position.x) +
      this._terrain.position.y;
    return _loc1_ < this.position.y - 2;
  }

  getMergingFixtures(): b2Fixture[] {
    let _loc2_: b2Body;
    let _loc3_: b2Fixture | null;
    const _loc1_: b2Fixture[] = [];
    const _loc4_ = this._bodies.length;
    let _loc5_ = 0;
    while (_loc5_ < _loc4_) {
      _loc2_ = this._bodies[_loc5_];
      _loc3_ = _loc2_.GetFixtureList();
      while (_loc3_) {
        _loc1_.push(_loc3_);
        _loc3_ = _loc3_.GetNext();
      }
      _loc5_++;
    }
    return _loc1_;
  }

  override toString(): string {
    return 'Debris.' + this._id;
  }

  get terrain(): TerrainActor {
    return this._terrain;
  }

  preventTerrainTunneling(_param1: number): void {
    this.mergeWithTerrain();
  }
}

implement(Debris, TerrainAwareActor);
