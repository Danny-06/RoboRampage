// com.miniclip.scrapattack.actors.dronebopper.DroneBopperActor
//
// Trap 20: BaseActor's constructor calls createBodies, which reads `_builder`; the original sets `_builder` and
// `_flyingConfig` before super(...): preSuper. The constructor enters the cargo state, whose enter() places the
// drone: it reads `terrain`, set just before. The original declares only a setter for `health`: the getter is
// written out, calling BaseActor's (trap 22). `_bonus` and `_flyingConfig` are stored and never read, as in the
// original. Implements EnemyRobot, which GameWrapper, Explosion, Statistics and WaveManager test.
import { as, implement, preSuper } from '../../../../../../flash/as3';
import { Point } from '../../../../../../flash/geom/Point';
import type Box2D from '../../../../../../vendor/box2dweb/box2d.js';
import type { Actor } from '../../../box2dgame/actors/Actor';
import type { TerrainActor } from '../../../terraingame/actors/TerrainActor';
import type { FlyingConfig } from '../../configs/FlyingConfig';
import { EnemyRobotState } from '../../fsm/EnemyRobotState';
import { BaseRobot } from '../BaseRobot';
import { EnemyRobot } from '../EnemyRobot';
import { Explosion } from '../Explosion';
import type { DroneBopperBuilder } from './DroneBopperBuilder';
import type { DroneBopperStateMachine } from './DroneBopperStateMachine';
import type { DroneBopperState } from './states/DroneBopperState';

export class DroneBopperActor extends BaseRobot implements EnemyRobot {
  private _builder!: DroneBopperBuilder;

  private _flyingConfig!: FlyingConfig;

  private _bonus: Actor | null = null;

  private _cargo: Actor | null = null;

  private _fsm: DroneBopperStateMachine;

  private _target: Actor | null = null;

  constructor(
    param1: TerrainActor,
    param2: DroneBopperBuilder,
    param3: FlyingConfig,
    param4: DroneBopperStateMachine,
    param5: Actor | null,
    param6: Actor | null,
  ) {
    preSuper(new.target, (self) => {
      self._builder = param2;
      self._flyingConfig = param3;
    });
    super(param1.world, null);
    this.symbolID = 'DroneBopper';
    this.terrain = param1;
    this._fsm = param4;
    this._fsm.setOwner(this);
    this._fsm.changeState(this._fsm.cargoState);
    this._bonus = param5;
    this._cargo = param6;
  }

  override step(param1: number): void {
    super.step(param1);
    this.setAngle((0 - this.angle) / 100);
    this._fsm.update(param1);
    if (this.target) {
      // DroneBopperStateMachine holds only DroneBopper states; the import is type-only (states import this class).
      (this._fsm.currentState as DroneBopperState | null)!.navigate(param1);
    }
  }

  override takeDamage(param1: number): number {
    if (param1 > 0) {
      this._hit = true;
    }
    return super.takeDamage(param1);
  }

  override getPose(): string {
    return as(this._fsm.currentState, EnemyRobotState)!.pose;
  }

  protected override createBodies(param1: Box2D.Dynamics.b2FilterData): void {
    this.addBody(this._builder.getBody(param1));
  }

  protected override onExplosion(): void {
    const _loc1_ = new Explosion(this._world, this.position.clone(), 1, 1, null);
    this._world.addActor(_loc1_);
    const _loc2_ = this._builder.getDebris(this);
    const _loc3_ = _loc2_.length;
    let _loc4_ = 0;
    while (_loc4_ < _loc3_) {
      this._world.addActor(_loc2_[_loc4_]);
      _loc4_++;
    }
    if (this._cargo) {
      this._cargo.setPosition(this.position.add(new Point(0, 4)));
      this._cargo.setLinearVelocity(new Point(0, -1));
      this._world.addActor(this._cargo);
      this._cargo.takeDamage(10000);
      this._cargo = null;
    }
    super.onExplosion();
  }

  get cargo(): Actor | null {
    return this._cargo;
  }

  set cargo(param1: Actor | null) {
    this._cargo = param1;
  }

  get target(): Actor | null {
    return this._target;
  }

  set target(param1: Actor | null) {
    this._target = param1;
  }

  override get health(): number {
    return super.health;
  }

  override set health(param1: number) {
    this._health = param1;
  }
}

implement(DroneBopperActor, EnemyRobot);
