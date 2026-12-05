// com.miniclip.scrapattack.actors.crazygun.CrazyGun
//
// Trap 20: BaseActor's constructor calls createBodies, which reads `_builder` and sets the body and joint fields;
// the original sets `_builder` and `_cage` before super(...). Those two are set in preSuper, and the fields
// createBodies sets have no initialiser (useDefineForClassFields is off, so a field without one keeps what
// createBodies stored). The original declares only a setter for `health`: the getter is written out, calling
// BaseActor's (trap 22). Implements EnemyRobot, which GameWrapper, Explosion, Statistics and WaveManager test.
// `_inclinationInertia` is never read and getTerrainNormal never called, as in the original.
import { as, implement, int, preSuper } from '../../../../../../flash/as3';
import { Point } from '../../../../../../flash/geom/Point';
import Box2D from '../../../../../../vendor/box2dweb/box2d.js';
import { Action } from '../../../box2dgame/actions/Action';
import { Shoot } from '../../../box2dgame/actions/Shoot';
import type { Actor } from '../../../box2dgame/actors/Actor';
import { Projectile } from '../../../box2dgame/actors/Projectile';
import type { ContactNotification } from '../../../box2dgame/types/ContactNotification';
import { TerrainActor } from '../../../terraingame/actors/TerrainActor';
import { Aim } from '../../actions/Aim';
import type { MotionConfig } from '../../configs/MotionConfig';
import { EnemyRobotState } from '../../fsm/EnemyRobotState';
import { Granade } from '../../gadgets/Granade';
import type { Gun } from '../../gadgets/Gun';
import { CategoryBits } from '../../utils/CategoryBits';
import { Materials } from '../../utils/Materials';
import { CageActor } from '../CageActor';
import { EnemyRobot } from '../EnemyRobot';
import { Explosion } from '../Explosion';
import { LandRobot } from '../LandRobot';
import type { CrazyGunBuilder } from './CrazyGunBuilder';
import type { CrazyGunConfig } from './CrazyGunConfig';
import type { CrazyGunStateMachine } from './CrazyGunStateMachine';

const { b2Vec2 } = Box2D.Common.Math;
const { b2FilterData } = Box2D.Dynamics;

type b2Body = Box2D.Dynamics.b2Body;
type b2RevoluteJoint = Box2D.Dynamics.Joints.b2RevoluteJoint;

export class CrazyGun extends LandRobot implements EnemyRobot {
  protected _trunk!: b2Body | null;

  protected _wheelA!: b2Body | null;

  protected _wheelB!: b2Body | null;

  protected _motorA!: b2RevoluteJoint | null;

  protected _motorB!: b2RevoluteJoint | null;

  private _target: Actor | null = null;

  private _fsm: CrazyGunStateMachine;

  private _inclinationInertia = 20;

  private _terrainNormalCache: Point | null = null;

  private _wheelsBase!: b2Body | null;

  private _waistJoint!: b2RevoluteJoint | null;

  private _builder!: CrazyGunBuilder;

  private _crazyGunConfig: CrazyGunConfig;

  private _weapon: Gun;

  private _targetWeaponAngle = 0;

  private _bonus: Actor | null = null;

  private _cage!: CageActor;

  constructor(
    param1: TerrainActor,
    param2: CageActor,
    param3: CrazyGunBuilder,
    param4: MotionConfig,
    param5: CrazyGunConfig,
    param6: CrazyGunStateMachine,
    param7: Actor | null,
  ) {
    preSuper(new.target, (self) => {
      self._builder = param3;
      self._cage = param2;
    });
    const _loc8_ = new b2FilterData();
    _loc8_.categoryBits = CategoryBits.ENEMY;
    _loc8_.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO;
    super(param1.world, param4, _loc8_);
    this.terrain = param1;
    this.symbolID = 'crazygun.CrazyGun';
    this._crazyGunConfig = param5;
    this._fsm = param6;
    this._fsm.setOwner(this);
    this._fsm.changeState(this._fsm.followingState);
    this.orientation = 1;
    this._health = 50;
    this._weapon = this._builder.getWeapon(this);
    this._gadgets.push(this._weapon);
    this._bonus = param7;
  }

  override performAction(param1: Action): void {
    switch (param1.id) {
      case Action.TURN:
        this.turn(param1.orientation);
        break;
      case Action.RUN:
        this.walk(param1.orientation * this.motionConfig.runSpeed);
        break;
      case Action.WALK:
        this.walk(param1.orientation * this.motionConfig.walkSpeed);
        break;
      case Aim.AIM:
        this.aim(as(param1, Aim)!.target!);
        break;
      case Action.SHOOT:
        this.shoot(as(param1, Shoot)!.target!);
        break;
      case Action.STOP_SHOOTING:
        this.stopShooting();
    }
  }

  canRetreat(): boolean {
    let _loc1_ = true;
    if (this.position.x < this._cage.rectangle.left + 2.5) {
      _loc1_ = false;
    }
    if (this.position.x > this._cage.rectangle.right - 2.5) {
      _loc1_ = false;
    }
    return _loc1_;
  }

  private turn(param1: number): void {
    if (param1 != this.orientation) {
      this.orientation = int(param1);
    }
  }

  override step(param1: number): void {
    this._fsm.update(1);
    super.step(param1);
    this.clearCache();
    this._aim();
  }

  private clearCache(): void {
    this._terrainNormalCache = null;
  }

  override getPose(): string {
    return as(this._fsm.currentState, EnemyRobotState)!.pose;
  }

  private shoot(param1: Point): void {
    this.aim(param1);
    this._weapon.activate(param1);
  }

  protected stopShooting(): void {
    this._weapon.stopShooting();
  }

  private aim(param1: Point): void {
    const _loc2_ = param1.subtract(this._weapon.position.add(this.position));
    this._targetWeaponAngle = Math.atan2(_loc2_.y, _loc2_.x);
    this._targetWeaponAngle %= Math.PI * 2;
  }

  private _aim(): void {
    this._weapon.angle = this.interpolateAngles(this._weapon.angle, this._targetWeaponAngle, 0.1);
  }

  throwGranade(): void {
    const _loc1_ = new b2FilterData();
    _loc1_.categoryBits = CategoryBits.ENEMY_AMMO;
    _loc1_.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO;
    const _loc2_ = new Explosion(this.world, this.position, 3, 600, this);
    const _loc3_: Projectile = new Granade(this._world, null, null, Materials.GRANADE, _loc1_, _loc2_);
    _loc3_.symbolID = 'crazygun.Granade';
    _loc3_.setPosition(this.position.add(new Point(0, -76 / 30)));
    _loc3_.setLinearVelocity(new Point(this.orientation * 5, -5));
    this._world.addActor(_loc3_);
  }

  private interpolateAngles(param1: number, param2: number, param3: number): number {
    const _loc4_ = Math.sin(param1);
    const _loc5_ = Math.cos(param1);
    const _loc6_ = Math.sin(param2);
    const _loc7_ = Math.cos(param2);
    return Math.atan2(_loc4_ - (_loc4_ - _loc6_) * param3, _loc5_ - (_loc5_ - _loc7_) * param3);
  }

  protected override walk(param1: number): void {
    this._motorA!.SetMotorSpeed(param1 * this.motionConfig.wheelRatio);
    this._motorB!.SetMotorSpeed(param1 * this.motionConfig.wheelRatio);
  }

  protected override isOnGround(): boolean {
    let _loc1_ = this.isWheelOnGround(this._wheelA!);
    if (!_loc1_) {
      _loc1_ = this.isWheelOnGround(this._wheelB!);
    }
    return _loc1_;
  }

  protected override onCollision(param1: ContactNotification): void {
    super.onCollision(param1);
    if (param1.actorB instanceof CageActor) {
      this.orientation = -this.orientation;
    }
  }

  override takeDamage(param1: number): number {
    if (param1 > 0) {
      this._hit = true;
    }
    return super.takeDamage(param1);
  }

  protected override onExplosion(): void {
    const _loc1_ = this._builder.getDebris(this);
    const _loc2_ = _loc1_.length;
    let _loc3_ = 0;
    while (_loc3_ < _loc2_) {
      this._world.addActor(_loc1_[_loc3_]);
      _loc3_++;
    }
    const _loc4_ = new Explosion(this._world, new Point(this.position.x, this.position.y - 1), 2, 1, null);
    _loc4_.setLinearVelocity(this.linearVelocity.clone());
    this._world.addActor(_loc4_);
    if (this._bonus) {
      this._bonus.setPosition(this.position.clone());
      this._world.addActor(this._bonus);
    }
    super.onExplosion();
  }

  protected getTerrainNormal(): Point {
    let _loc2_: Box2D.Dynamics.Contacts.b2ContactEdge | null;
    let _loc5_: Box2D.Collision.b2Manifold;
    if (this._terrainNormalCache) {
      return this._terrainNormalCache;
    }
    let _loc1_ = new Point(0, -1);
    const _loc3_ = this.orientation == 1 ? this._wheelB! : this._wheelA!;
    let _loc4_ = 0;
    _loc2_ = _loc3_.GetContactList();
    while (_loc2_) {
      if (_loc2_.other.GetUserData() instanceof TerrainActor) {
        if (_loc2_.contact.IsTouching()) {
          _loc5_ = _loc2_.contact.GetManifold();
          if (_loc5_.m_localPlaneNormal.x != 0) {
            _loc1_ = this.b2Vect2Point(_loc5_.m_localPlaneNormal);
          }
        }
      }
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- counted and never read, as in the original
      _loc4_++;
      _loc2_ = _loc2_.next;
    }
    this._terrainNormalCache = _loc1_;
    return _loc1_;
  }

  protected override createBodies(param1: Box2D.Dynamics.b2FilterData): void {
    this._trunk = this._builder.getTrunk(param1);
    this._wheelsBase = this._builder.getBase(param1);
    this._wheelA = this._builder.getWheel(param1);
    this._wheelB = this._builder.getWheel(param1);
    this._motorA = this._builder.createMotor(this._wheelsBase, this._wheelA, -1);
    this._motorB = this._builder.createMotor(this._wheelsBase, this._wheelB, 1);
    this._waistJoint = this._builder.createWaistJoint(this._wheelsBase, this._trunk);
    this.addBody(this._trunk);
    this.addBody(this._wheelsBase);
    this.addBody(this._wheelA);
    this.addBody(this._wheelB);
    this.addJoint(this._motorA!);
    this.addJoint(this._motorB!);
    this.addJoint(this._waistJoint!);
  }

  private isWheelOnGround(param1: b2Body): boolean {
    let _loc3_: Actor | null;
    let _loc2_ = false;
    let _loc4_ = param1.GetContactList();
    while (_loc4_) {
      // Actor is an interface without a runtime value; body user data is always an actor or null.
      _loc3_ = (_loc4_.other.GetUserData() as Actor | null) ?? null;
      if (!(_loc3_ instanceof Projectile) && !(_loc3_ instanceof CageActor) && _loc4_.contact.IsTouching()) {
        _loc2_ = true;
      }
      _loc4_ = _loc4_.next;
    }
    return _loc2_;
  }

  get weapon(): Gun {
    return this._weapon;
  }

  get target(): Actor | null {
    return this._target;
  }

  set target(param1: Actor | null) {
    this._target = param1;
  }

  get motorSpeed(): number {
    if (!this._motorA) {
      return 0;
    }
    return this._motorA.GetMotorSpeed();
  }

  get wheelAngleA(): number {
    if (!this._motorA) {
      return 0;
    }
    return this._motorA.GetJointAngle();
  }

  get wheelAngleB(): number {
    if (!this._motorB) {
      return 0;
    }
    return this._motorB.GetJointAngle();
  }

  get baseAngle(): number {
    if (!this._waistJoint) {
      return 0;
    }
    return this._waistJoint.GetJointAngle();
  }

  get crazyGunConfig(): CrazyGunConfig {
    return this._crazyGunConfig;
  }

  get weaponAngle(): number {
    return this._weapon.angle;
  }

  override get health(): number {
    return super.health;
  }

  override set health(param1: number) {
    this._health = param1;
  }

  override setPosition(param1: Point): void {
    if (this._trunk) {
      this._trunk.SetPosition(new b2Vec2(param1.x, param1.y - 0.6));
    }
    if (this._wheelsBase) {
      this._wheelsBase.SetPosition(new b2Vec2(param1.x, param1.y - 0.6));
    }
    if (this._wheelA) {
      this._wheelA.SetPosition(new b2Vec2(param1.x - 0.5, param1.y - 0.6));
    }
    if (this._wheelB) {
      this._wheelB.SetPosition(new b2Vec2(param1.x + 0.5, param1.y - 0.6));
    }
  }

  override applyImpulse(param1: Point, param2: Point): void {
    let _loc5_: b2Body;
    const _loc3_ = int(this._bodies.length);
    let _loc4_ = 0;
    while (_loc4_ < _loc3_) {
      _loc5_ = this._bodies[_loc4_];
      _loc5_.ApplyImpulse(this.point2b2Vect2(param1), this.point2b2Vect2(param2));
      _loc4_++;
    }
  }

  override setLinearVelocity(param1: Point): void {
    super.setLinearVelocity(param1);
  }
}

implement(CrazyGun, EnemyRobot);
