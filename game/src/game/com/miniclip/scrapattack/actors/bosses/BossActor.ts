// com.miniclip.scrapattack.actors.bosses.BossActor
//
// Trap 20: createBodies runs during BaseActor's constructor, reads _builder and sets the body, hatch and shoulder
// saw fields; the original sets _cage, _builder and _bossConfig before super(...). Those and the other fields'
// initial values are set in preSuper. createBodies stores the left shoulder saw in `_shSawRight` and the right
// one in `_shSawLeft`, as in the original. `_weaponDictionary`, a Dictionary keyed by weapon bit, is a Map made on
// the first deployWeapon; retractWeapon reads it without a test, as the original does. deployWeapon makes a
// BossSaw from any weapon's fixture, the bazooka's too, as in the original. poopEnemy does nothing.
// The original declares only a setter for `health`: the getter is written out (trap 22).
// `currentState` is `_fsm.currentState as BossState`. The states import this class, so BossState is imported for
// its type only and the cast is unchecked: the machine only ever holds BossStates (BossStateMachine.init).
// Implements EnemyRobot, which GameWrapper, Explosion, Statistics and WaveManager test with `is`.
import { as, implement, int, preSuper } from '../../../../../../flash/as3';
import { Point } from '../../../../../../flash/geom/Point';
import Box2D from '../../../../../../vendor/box2dweb/box2d.js';
import type { Actor } from '../../../box2dgame/actors/Actor';
import type { ContactNotification } from '../../../box2dgame/types/ContactNotification';
import type { TerrainActor } from '../../../terraingame/actors/TerrainActor';
import { EnemyRobotState } from '../../fsm/EnemyRobotState';
import { CategoryBits } from '../../utils/CategoryBits';
import type { RobotFactory } from '../../utils/RobotFactory';
import { BaseRobot } from '../BaseRobot';
import type { CageActor } from '../CageActor';
import { EnemyRobot } from '../EnemyRobot';
import { Explosion } from '../Explosion';
import type { BossBuilder } from './BossBuilder';
import type { BossConfig } from './BossConfig';
import { BossSaw } from './BossSaw';
import type { BossShoulderSaw } from './BossShoulderSaw';
import type { BossStateMachine } from './BossStateMachine';
import { BossWeapons } from './BossWeapons';
import type { BossState } from './states/BossState';

const { b2FilterData } = Box2D.Dynamics;

type b2Fixture = Box2D.Dynamics.b2Fixture;

export class BossActor extends BaseRobot implements EnemyRobot {
  private _builder!: BossBuilder;

  private _bossConfig!: BossConfig;

  private _bonus!: Actor | null;

  private _fsm!: BossStateMachine;

  private _target!: Actor | null;

  private _cage!: CageActor;

  private _shSawRight!: BossShoulderSaw;

  private _shSawLeft!: BossShoulderSaw;

  private _mainSaw!: BossSaw | null;

  private _weaponDictionary!: Map<number, b2Fixture | null> | null;

  private _robotFactory!: RobotFactory;

  private _hatchFixture!: b2Fixture;

  constructor(
    param1: TerrainActor,
    param2: CageActor,
    param3: BossBuilder,
    param4: BossConfig,
    param5: BossStateMachine,
    param6: Actor | null,
    param7: RobotFactory,
  ) {
    preSuper(new.target, (self) => {
      self._bonus = null;
      self._target = null;
      self._mainSaw = null;
      self._weaponDictionary = null;
      self._cage = param2;
      self._builder = param3;
      self._bossConfig = param4;
    });
    const _loc8_ = new b2FilterData();
    _loc8_.categoryBits = CategoryBits.ENEMY;
    _loc8_.maskBits =
      CategoryBits.ALL -
      CategoryBits.ENEMY -
      CategoryBits.ENEMY_AMMO -
      CategoryBits.TERRAIN -
      CategoryBits.CAGE;
    super(param1.world, _loc8_);
    this.symbolID = 'Boss';
    this.terrain = param1;
    this._fsm = param5;
    this._fsm.setOwner(this);
    this._fsm.changeState(this._fsm.normalState);
    this._bonus = param6;
    this._robotFactory = param7;
  }

  override step(param1: number): void {
    super.step(param1);
    this._shSawRight.step(param1);
    this._shSawLeft.step(param1);
    if (this._mainSaw) {
      this._mainSaw.step(param1);
    }
    this._fsm.update(param1);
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

  protected override onCollision(param1: ContactNotification): void {
    if (param1.actorB == this.target) {
      if (param1.fixtureA == this._shSawLeft.fixture) {
        this._shSawLeft.setContactInfo(param1);
      }
      if (param1.fixtureA == this._shSawRight.fixture) {
        this._shSawRight.setContactInfo(param1);
      }
      if (this._mainSaw) {
        if (param1.fixtureA == this._mainSaw.fixture) {
          this._mainSaw.setContactInfo(param1);
        }
      }
    }
    super.onCollision(param1);
  }

  protected override onExplosion(): void {
    let _loc4_: Explosion | null = null;
    if (this._bodies.length < 1) {
      return;
    }
    const _loc1_ = this._builder.getDebris(this);
    const _loc2_ = _loc1_.length;
    let _loc3_ = 0;
    while (_loc3_ < _loc2_) {
      this._world.addActor(_loc1_[_loc3_]);
      _loc3_++;
    }
    const _loc5_: Point[] = [];
    _loc5_.push(new Point(0, -1.5));
    _loc5_.push(new Point(-2.5, 1));
    _loc5_.push(new Point(2.5, 1));
    _loc5_.push(new Point(0, 1.5));
    let _loc6_ = 0;
    while (_loc6_ < _loc5_.length) {
      _loc4_ = new Explosion(this._world, _loc5_[_loc6_].add(this.position), 2, 1, null);
      _loc4_.setLinearVelocity(this.linearVelocity.clone());
      this._world.addActor(_loc4_);
      _loc6_++;
    }
    if (this._bonus) {
      this._bonus.setPosition(this.position.clone());
      this._world.addActor(this._bonus);
    }
    super.onExplosion();
  }

  protected override createBodies(param1: Box2D.Dynamics.b2FilterData): void {
    const _loc2_ = this.addBody(this._builder.getBody(param1));
    this._hatchFixture = this._builder.getHatchFixture(_loc2_);
    this._shSawRight = this._builder.getShoulderSawLeft(_loc2_);
    this._shSawLeft = this._builder.getShoulderSawRight(_loc2_);
  }

  poopEnemy(): void {}

  deployWeapon(param1: number): b2Fixture | null {
    param1 = int(param1);
    let _loc2_: b2Fixture | null = null;
    if (!this._weaponDictionary) {
      this._weaponDictionary = new Map();
    }
    if (!this._weaponDictionary.get(param1)) {
      _loc2_ = this._builder.addWeapon(this._bodies[0], param1);
      this._mainSaw = new BossSaw(_loc2_!, 7);
      this._weaponDictionary.set(param1, _loc2_);
    }
    return this._weaponDictionary.get(param1) ?? null;
  }

  retractWeapon(param1: number): void {
    param1 = int(param1);
    const _loc2_ = this._weaponDictionary!.get(param1) ?? null;
    if (_loc2_) {
      this._builder.removeWeapon(this._bodies[0], _loc2_);
    }
    this._weaponDictionary!.set(param1, null);
    if (param1 == BossWeapons.SAW) {
      this._mainSaw = null;
    }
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

  get cage(): CageActor {
    return this._cage;
  }

  get shoulderSawRight(): BossShoulderSaw {
    return this._shSawRight;
  }

  get shoulderSawLeft(): BossShoulderSaw {
    return this._shSawLeft;
  }

  get currentState(): BossState {
    return this._fsm.currentState as BossState;
  }

  get builder(): BossBuilder {
    return this._builder;
  }

  get bossConfig(): BossConfig {
    return this._bossConfig;
  }

  get robotFactory(): RobotFactory {
    return this._robotFactory;
  }

  get hatchFixture(): b2Fixture {
    return this._hatchFixture;
  }
}

implement(BossActor, EnemyRobot);
