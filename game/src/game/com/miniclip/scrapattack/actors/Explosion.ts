// com.miniclip.scrapattack.actors.Explosion
//
// Fields set before super(...) and the field initialisers run in preSuper (trap 20). The original's private
// `_radius` and `_velocity` are fields of their own beside BallActor's private `_radius` and BaseActor's private
// `_velocity`: ActionScript keeps each class's privates apart, TypeScript does not allow the same private name in a
// subclass. They are `explosion_radius` and `explosion_velocity` here. Both radii hold the constructor's third
// argument and never change.
import { int, isA, preSuper } from '../../../../../flash/as3';
import { Point } from '../../../../../flash/geom/Point';
import type Box2D from '../../../../../vendor/box2dweb/box2d.js';
import type { Actor } from '../../box2dgame/actors/Actor';
import { BallActor } from '../../box2dgame/actors/BallActor';
import { Projectile } from '../../box2dgame/actors/Projectile';
import { Material } from '../../box2dgame/types/Material';
import type { World } from '../../box2dgame/World';
import { GlobalSettings } from '../GlobalSettings';
import { ScrapAttackAudio } from '../sound/ScrapAttackAudio';
import { ExplosionRayCast } from '../utils/ExplosionRayCast';
import type { ExplosionResult } from '../utils/ExplosionResult';
import { EnemyRobot } from './EnemyRobot';

export class Explosion extends BallActor {
  private _elapsed!: number;

  private _lifeSpan!: number;

  private explosion_radius!: number;

  private explosion_velocity!: Point;

  private _explosionRayCast!: ExplosionRayCast | null;

  private _damagePoints!: number;

  private _owner!: Actor | null;

  constructor(param1: World, param2: Point | null, param3: number, param4: number, param5: Actor | null) {
    preSuper(new.target, (self) => {
      self._elapsed = 0;
      self._lifeSpan = 1.1;
      self.explosion_radius = 0;
      self.explosion_velocity = new Point(0, 0);
      self._explosionRayCast = null;
      self._damagePoints = NaN;
      self._owner = null;
      self._owner = param5;
      self.explosion_radius = param3;
      self._damagePoints = param4;
    });
    const _loc6_ = new Material(0, 0, 0);
    super(param1, param2, param3, _loc6_);
    let _loc7_ = int(Math.round((param3 - 1) * 3));
    _loc7_ = int(_loc7_ - 1);
    if (_loc7_ < 0) {
      _loc7_ = 0;
    }
    if (_loc7_ > 3) {
      _loc7_ = 3;
    }
    if (_loc7_ < 0) {
      _loc7_ = 0;
    }
    if (_loc7_ > 3) {
      _loc7_ = 3;
    }
    this.symbolID = 'Explosion' + '0' + _loc7_;
  }

  protected override onAddedToWorld(): void {
    super.onAddedToWorld();
    this._explosionRayCast = new ExplosionRayCast(this._world.world!, this.position, this.explosion_radius);
  }

  override step(param1: number): void {
    let _loc2_: ExplosionResult[];
    let _loc3_: Box2D.Dynamics.b2Fixture;
    super.step(param1);
    if (this._elapsed == 0) {
      _loc2_ = this._explosionRayCast!.explode();
      this.damageVictims(_loc2_);
      if (this._damagePoints > 40) {
        this._world.requestSoundEffect(ScrapAttackAudio.EXPLOSION_LARGE);
      } else if (this._damagePoints > 20) {
        this._world.requestSoundEffect(ScrapAttackAudio.EXPLOSION_MEDIUM);
      } else {
        this._world.requestSoundEffect(ScrapAttackAudio.EXPLOSION_SMALL);
      }
      _loc3_ = this._bodies[0].GetFixtureList();
      this._bodies[0].DestroyFixture(_loc3_);
    }
    if (this._elapsed >= this._lifeSpan) {
      this._world.destroyActor(this);
    }
    this._elapsed += param1;
  }

  private damageVictims(param1: ExplosionResult[]): void {
    let _loc5_: ExplosionResult;
    let _loc6_: Box2D.Dynamics.b2Body;
    let _loc7_: Actor | null;
    const _loc2_: (Actor | null)[] = [];
    const _loc3_ = param1.length;
    let _loc4_ = 0;
    while (_loc4_ < _loc3_) {
      _loc5_ = param1[_loc4_];
      _loc6_ = _loc5_.body!;
      // Actor is an interface without a runtime value; body user data is always an actor or null.
      _loc7_ = (_loc6_.GetUserData() as Actor | null) ?? null;
      if (_loc7_ != this._owner) {
        if (!(Boolean(this._owner) && Boolean(isA(this._owner, EnemyRobot)) && isA(_loc7_, EnemyRobot))) {
          if (!(_loc7_ instanceof Projectile)) {
            _loc5_.force!.Multiply(GlobalSettings.explosionPushForce);
            _loc6_.ApplyForce(_loc5_.force!, _loc5_.location!);
            if (_loc2_.indexOf(_loc7_) < 0) {
              _loc7_!.takeDamage(this._damagePoints);
              _loc2_.push(_loc7_);
            }
          }
        }
      }
      _loc4_++;
    }
  }

  protected override createBodies(param1: Box2D.Dynamics.b2FilterData): void {
    super.createBodies(param1);
    const _loc2_ = this._bodies[0].GetFixtureList();
    _loc2_.SetSensor(true);
  }

  get damagePoints(): number {
    return this._damagePoints;
  }

  set damagePoints(param1: number) {
    this._damagePoints = param1;
  }

  get radius(): number {
    return this.explosion_radius;
  }

  set velocity(param1: Point) {
    this.explosion_velocity = param1;
  }

  get velocity(): Point {
    return this.explosion_velocity;
  }
}
