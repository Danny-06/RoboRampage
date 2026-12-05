// com.miniclip.scrapattack.actors.blimps.Blimp
//
// Trap 20: BaseActor's constructor calls createBodies, which reads `_builder` and sets `_shield`; the original
// sets `_builder`, `_flyingConfig` and `_blimpConfig` before super(...). All fields are set in preSuper.
// The original declares only a setter for `health` (BaseActor has the getter): the getter is written out, calling
// BaseActor's (trap 22). Implements EnemyRobot, which GameWrapper, Explosion, Statistics and WaveManager test.
// shoot() reads `_weapon.angle` before testing `_weapon`, as the original does.
import { as, implement, preSuper } from '../../../../../../flash/as3';
import { Point } from '../../../../../../flash/geom/Point';
import type { Rectangle } from '../../../../../../flash/geom/Rectangle';
import Box2D from '../../../../../../vendor/box2dweb/box2d.js';
import { Action } from '../../../box2dgame/actions/Action';
import { Fly } from '../../../box2dgame/actions/Fly';
import { Shoot } from '../../../box2dgame/actions/Shoot';
import type { Actor } from '../../../box2dgame/actors/Actor';
import type { ContactNotification } from '../../../box2dgame/types/ContactNotification';
import { BodyUtils } from '../../../box2dgame/utils/BodyUtils';
import type { TerrainActor } from '../../../terraingame/actors/TerrainActor';
import { Aim } from '../../actions/Aim';
import { Shield } from '../../actions/Shield';
import type { FlyingConfig } from '../../configs/FlyingConfig';
import { EnemyRobotState } from '../../fsm/EnemyRobotState';
import type { Gun } from '../../gadgets/Gun';
import { CategoryBits } from '../../utils/CategoryBits';
import { BaseRobot } from '../BaseRobot';
import { CageActor } from '../CageActor';
import { EnemyRobot } from '../EnemyRobot';
import { Explosion } from '../Explosion';
import type { BlimpBuilder } from './BlimpBuilder';
import type { BlimpConfig } from './BlimpConfig';
import { BlimpNavigator } from './BlimpNavigator';
import type { BlimpStateMachine } from './BlimpStateMachine';

const { b2FilterData } = Box2D.Dynamics;

export class Blimp extends BaseRobot implements EnemyRobot {
  private _targetWeaponAngle!: number;

  private _weapon!: Gun;

  private _target!: Actor | null;

  private _fsm!: BlimpStateMachine;

  private _navigator!: BlimpNavigator;

  private _thrusterAngle!: number;

  private _bodyUtils!: BodyUtils;

  private _shield!: Box2D.Dynamics.b2Fixture | null;

  private _actionZone!: Rectangle | null;

  private _builder!: BlimpBuilder;

  private _flyingConfig!: FlyingConfig;

  private _bonus!: Actor | null;

  private _blimpConfig!: BlimpConfig;

  constructor(
    param1: TerrainActor,
    param2: Rectangle | null,
    param3: BlimpBuilder,
    param4: BlimpConfig,
    param5: FlyingConfig,
    param6: BlimpStateMachine,
    param7: Actor | null,
  ) {
    preSuper(new.target, (self) => {
      self._targetWeaponAngle = 1.5707963267948966;
      self._target = null;
      self._thrusterAngle = 0;
      self._shield = null;
      self._actionZone = null;
      self._bonus = null;
      self._builder = param3;
      self._flyingConfig = param5;
      self._blimpConfig = param4;
    });
    const _loc8_ = new b2FilterData();
    _loc8_.categoryBits = CategoryBits.ENEMY;
    _loc8_.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO;
    super(param1.world, _loc8_);
    this.symbolID = 'Blimp';
    this.terrain = param1;
    this._actionZone = param2;
    this._navigator = new BlimpNavigator(this);
    this.orientation = 1;
    this._bodyUtils = new BodyUtils();
    this._fsm = param6;
    this._fsm.setOwner(this);
    this._weapon = this._builder.getWeapon(this);
    this._gadgets.push(this._weapon);
    this.centerOffset = new Point(0, 0.3);
    this._bonus = param7;
  }

  override takeDamage(param1: number): number {
    const _loc2_ = as(this._fsm.currentState, EnemyRobotState)!.takeDamage(param1);
    if (_loc2_ > 0) {
      this._hit = true;
    }
    return super.takeDamage(_loc2_);
  }

  override step(param1: number): void {
    this._fsm.update();
    this._navigator.update();
    super.step(param1);
    this._bodyUtils.compensateGravity(this._bodies[0], param1);
    this._aim();
  }

  override performAction(param1: Action): void {
    switch (param1.id) {
      case Action.FLY:
        this.flyTo(as(param1, Fly)!.targetLocation, as(param1, Fly)!.speed);
        break;
      case Aim.AIM:
        this.aim(as(param1, Aim)!.target!);
        break;
      case Action.SHOOT:
        this.shoot(as(param1, Shoot)!.target!);
        break;
      case Shield.SHIELD:
        this.setShield(as(param1, Shield)!.shieldOn);
        break;
      default:
        super.performAction(param1);
    }
  }

  override getPose(): string {
    return as(this._fsm.currentState, EnemyRobotState)!.pose;
  }

  fly(param1: Point): void {
    this.applyImpulse(param1, this.position);
    this.stabilize();
  }

  private flyTo(param1: Point, param2: number): void {
    this._navigator.speed = param2;
    this._navigator.targetLocation = param1;
  }

  private stabilize(): void {
    const _loc1_ = this._bodies[0].GetAngle();
    this._bodies[0].ApplyTorque(-_loc1_ * this._flyingConfig.stabilizationTorque);
  }

  private shoot(param1: Point): void {
    this.aim(param1);
    if (Math.abs(this._weapon.angle - this._targetWeaponAngle) < 0.1 && Boolean(this._weapon)) {
      this._weapon.activate(param1);
    }
  }

  private aim(param1: Point): void {
    const _loc2_ = param1.subtract(this._weapon.position.add(this.position));
    this._targetWeaponAngle = Math.atan2(_loc2_.y, _loc2_.x);
    this._targetWeaponAngle %= Math.PI * 2;
  }

  protected override onAddedToWorld(): void {
    this._fsm.changeState(this._fsm.travellingState);
    super.onAddedToWorld();
  }

  protected override createBodies(param1: Box2D.Dynamics.b2FilterData): void {
    const _loc2_ = this._builder.getBody(param1);
    this._shield = this._builder.getShieldFromBody(_loc2_);
    this.addBody(_loc2_);
  }

  private setShield(param1: boolean): void {
    if (!this._shield) {
      return;
    }
    const _loc2_ = this._shield.GetFilterData();
    if (param1) {
      _loc2_.categoryBits = CategoryBits.ENEMY;
    } else {
      _loc2_.categoryBits = CategoryBits.ENEMY_AMMO;
    }
    this._shield.SetFilterData(_loc2_);
  }

  private _aim(): void {
    const _loc1_ = this._targetWeaponAngle - this._weapon.angle;
    this._weapon.angle += _loc1_ / 10;
  }

  protected override onCollision(param1: ContactNotification): void {
    if (param1.actorB instanceof CageActor) {
      this.orientation = -this.orientation;
      this._fsm.changeState(this._fsm.travellingState);
    } else if (param1.fixtureA != this._shield) {
      super.onCollision(param1);
    }
  }

  protected override onExplosion(): void {
    if (this._bodies.length < 1) {
      return;
    }
    const _loc1_ = this._bodies[0].GetAngle() * 1;
    const _loc2_ = this._builder.getDebris(this, _loc1_);
    const _loc3_ = _loc2_.length;
    let _loc4_ = 0;
    while (_loc4_ < _loc3_) {
      this._world.addActor(_loc2_[_loc4_]);
      _loc4_++;
    }
    const _loc5_ = new Explosion(this._world, this.position.clone(), 2, 1, null);
    _loc5_.setLinearVelocity(this.linearVelocity.clone());
    this._world.addActor(_loc5_);
    if (this._bonus) {
      this._bonus.setPosition(this.position.clone());
      this._world.addActor(this._bonus);
    }
    super.onExplosion();
  }

  get target(): Actor | null {
    return this._target;
  }

  set target(param1: Actor | null) {
    this._target = param1;
  }

  get weaponAngle(): number {
    return this._weapon.angle;
  }

  get navigator(): BlimpNavigator {
    return this._navigator;
  }

  get actionZone(): Rectangle | null {
    return this._actionZone;
  }

  override get health(): number {
    return super.health;
  }

  override set health(param1: number) {
    this._health = param1;
  }

  get blimpConfig(): BlimpConfig {
    return this._blimpConfig;
  }

  override setPosition(param1: Point): void {
    super.setPosition(param1);
  }
}

implement(Blimp, EnemyRobot);
