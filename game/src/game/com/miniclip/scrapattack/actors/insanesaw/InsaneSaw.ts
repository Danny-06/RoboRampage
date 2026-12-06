// com.miniclip.scrapattack.actors.insanesaw.InsaneSaw
//
// Trap 20: createBodies runs during BaseActor's constructor, reads _builder and sets the body fields; the
// original sets _builder and _sawConfig before super(...). All fields are set in preSuper.
// The original declares only a setter for `health`: the getter is written out (see RoboMe).
// Implements EnemyRobot, which GameWrapper, Explosion, Statistics and WaveManager test with `is`.
import { as, implement, int, preSuper } from '../../../../../../flash/as3';
import { Point } from '../../../../../../flash/geom/Point';
import Box2D from '../../../../../../vendor/box2dweb/box2d.js';
import { Action } from '../../../box2dgame/actions/Action';
import type { Actor } from '../../../box2dgame/actors/Actor';
import { Projectile } from '../../../box2dgame/actors/Projectile';
import type { ContactNotification } from '../../../box2dgame/types/ContactNotification';
import { TerrainActor } from '../../../terraingame/actors/TerrainActor';
import { Shield } from '../../actions/Shield';
import type { MotionConfig } from '../../configs/MotionConfig';
import { EnemyRobotState } from '../../fsm/EnemyRobotState';
import { ScrapAttackAudio } from '../../sound/ScrapAttackAudio';
import { CategoryBits } from '../../utils/CategoryBits';
import { EnemyRobot } from '../EnemyRobot';
import { Explosion } from '../Explosion';
import { LandRobot } from '../LandRobot';
import { RoboMe } from '../robome/RoboMe';
import { SpinSaw } from './actions/SpinSaw';
import type { InsaneSawBuilder } from './InsaneSawBuilder';
import type { InsaneSawStateMachine } from './InsaneSawStateMachine';
import type { SawConfig } from './SawConfig';

const { b2CircleShape } = Box2D.Collision.Shapes;
const { b2Vec2 } = Box2D.Common.Math;
const { b2FilterData } = Box2D.Dynamics;

type b2Body = Box2D.Dynamics.b2Body;

export class InsaneSaw extends LandRobot implements EnemyRobot {
  protected _legs!: b2Body | null;

  protected _trunk!: b2Body | null;

  protected _motor!: Box2D.Dynamics.Joints.b2RevoluteJoint | null;

  private _target!: Actor | null;

  private _sawJoint!: Box2D.Dynamics.Joints.b2RevoluteJoint | null;

  private _fsm!: InsaneSawStateMachine;

  private _inclinationInertia!: number;

  private _sawBlade!: Box2D.Dynamics.b2Fixture | null;

  private _terrainNormalCache!: Point | null;

  private _sawConfig!: SawConfig;

  private _builder!: InsaneSawBuilder;

  protected _sawContact!: boolean;

  protected _sawContactInfo!: ContactNotification | null;

  private _bonus!: Actor | null;

  constructor(
    param1: TerrainActor,
    param2: InsaneSawBuilder,
    param3: MotionConfig,
    param4: SawConfig,
    param5: InsaneSawStateMachine,
    param6: Actor | null,
  ) {
    preSuper(new.target, (self) => {
      self._legs = null;
      self._trunk = null;
      self._motor = null;
      self._target = null;
      self._sawJoint = null;
      self._inclinationInertia = 20;
      self._sawBlade = null;
      self._terrainNormalCache = null;
      self._sawContact = false;
      self._sawContactInfo = null;
      self._bonus = null;
      self._builder = param2;
      self._sawConfig = param4;
    });
    const _loc7_ = new b2FilterData();
    _loc7_.categoryBits = CategoryBits.ENEMY;
    _loc7_.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO;
    super(param1.world, param3, _loc7_);
    const _loc8_ = 1 + Math.random() * 0.2 - 0.1;
    this.motionConfig.walkSpeed *= _loc8_;
    this.motionConfig.runSpeed *= _loc8_;
    this.terrain = param1;
    this.symbolID = 'InsaneSaw';
    this._fsm = param5;
    this._fsm.setOwner(this);
    this._fsm.changeState(this._fsm.followingState);
    this.orientation = 1;
    this._bonus = param6;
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
      case Shield.SHIELD:
        this.setShield(as(param1, Shield)!.shieldOn);
        break;
      case SpinSaw.SPIN_SAW:
        this.setSpinning(as(param1, SpinSaw)!.spinning);
    }
  }

  protected override isOnGround(): boolean {
    return true;
  }

  override step(param1: number): void {
    this._fsm.update(1);
    super.step(param1);
    this.clearCache();
    this.alignToTerrain();
    if (this._fsm.currentState == this._fsm.chargingState) {
      this.testSawCollision();
    }
  }

  private testSawCollision(): void {
    let _loc3_: Actor | null;
    let _loc1_ = false;
    let _loc2_ = this._sawBlade!.GetBody().GetContactList();
    while (_loc2_) {
      if (_loc2_.contact.GetFixtureA() == this._sawBlade || _loc2_.contact.GetFixtureB() == this._sawBlade) {
        // Actor is an interface without a runtime value; body user data is always an actor or null.
        _loc3_ = (_loc2_.other.GetUserData() as Actor | null) ?? null;
        if (_loc3_ instanceof RoboMe) {
          _loc1_ = true;
          _loc3_.takeDamage(this._sawConfig.sawDamage);
        }
      }
      _loc2_ = _loc2_.next;
    }
    if (!this._sawContact && _loc1_) {
      this._world.requestSoundEffect(ScrapAttackAudio.INSANE_SAW_SAW_SPINNING);
    } else if (this._sawContact && !_loc1_) {
      this._world.requestSoundEffectStop(ScrapAttackAudio.INSANE_SAW_SAW_SPINNING);
    }
    this._sawContact = _loc1_;
    if (!_loc1_) {
      this._sawContactInfo = null;
    }
  }

  protected override onRemovedFromWorld(): void {
    super.onRemovedFromWorld();
    this._world.requestSoundEffectStop(ScrapAttackAudio.INSANE_SAW_SAW_SPINNING);
  }

  override takeDamage(param1: number): number {
    const _loc2_ = as(this._fsm.currentState, EnemyRobotState)!.takeDamage(param1);
    if (_loc2_ > 0) {
      this._hit = true;
    }
    return super.takeDamage(_loc2_);
  }

  override getPose(): string {
    return as(this._fsm.currentState, EnemyRobotState)!.pose;
  }

  override setPosition(param1: Point): void {
    this._trunk!.SetPosition(new b2Vec2(param1.x, param1.y - 0.6));
    if (this._legs) {
      this._legs.SetPosition(new b2Vec2(param1.x, param1.y - 0.6));
    }
  }

  protected override createBodies(param1: Box2D.Dynamics.b2FilterData): void {
    this._trunk = this._builder.getTrunk(param1);
    this._legs = this._builder.getWheel(param1);
    this._motor = this._builder.getMotor(this._trunk, this._legs);
    this._sawBlade = this._builder.buildSaw(this._trunk);
    this.addBody(this._trunk);
    this.addBody(this._legs);
    this.addJoint(this._motor!);
  }

  protected override walk(param1: number): void {
    let _loc4_ = 0;
    let _loc2_ = 0;
    const _loc3_ = this.getTerrainNormal();
    if (_loc3_.x != 0) {
      _loc4_ = int(Math.round(param1 / Math.abs(param1)));
      _loc2_ = _loc4_ * Math.abs(_loc3_.x);
      this.applyImpulse(new Point(_loc2_, 0), this.position);
    }
    this._motor!.SetMotorSpeed(param1 * this.motionConfig.wheelRatio);
  }

  private setShield(param1: boolean): void {
    if (!this._sawBlade) {
      return;
    }
    const _loc2_ = this._sawBlade.GetFilterData();
    if (param1) {
      _loc2_.categoryBits = CategoryBits.ENEMY;
    } else {
      _loc2_.categoryBits = CategoryBits.ENEMY_AMMO;
    }
    this._sawBlade.SetFilterData(_loc2_);
  }

  private setSpinning(param1: boolean): void {
    if (!this._sawBlade) {
      return;
    }
    const _loc2_ = this._sawBlade.GetFilterData();
    if (param1) {
      _loc2_.maskBits =
        CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO - CategoryBits.TERRAIN;
    } else {
      _loc2_.maskBits =
        CategoryBits.ALL -
        CategoryBits.ENEMY -
        CategoryBits.ENEMY_AMMO -
        CategoryBits.HERO -
        CategoryBits.TERRAIN;
    }
    this._sawBlade.SetFilterData(_loc2_);
  }

  protected override onCollision(param1: ContactNotification): void {
    if (param1.fixtureA == this._sawBlade) {
      if (param1.actorB instanceof RoboMe) {
        this._sawContactInfo = param1;
      }
      if (param1.actorB instanceof Projectile) {
        as(this._fsm.currentState, EnemyRobotState)!.takeDamage(0);
      }
    } else {
      super.onCollision(param1);
    }
  }

  protected override onExplosion(): void {
    const _loc1_ = this._builder.getDebris(this);
    const _loc2_ = _loc1_.length;
    let _loc3_ = 0;
    while (_loc3_ < _loc2_) {
      this._world.addActor(_loc1_[_loc3_]);
      _loc3_++;
    }
    const _loc4_ = new Explosion(this._world, new Point(this.position.x, this.position.y - 1), 1, 1, this);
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
    let _loc4_: Box2D.Collision.b2Manifold;
    if (this._terrainNormalCache) {
      return this._terrainNormalCache;
    }
    let _loc1_ = new Point(0, -1);
    let _loc3_ = 0;
    _loc2_ = this._legs!.GetContactList();
    while (_loc2_) {
      if (_loc2_.other.GetUserData() instanceof TerrainActor) {
        if (_loc2_.contact.IsTouching()) {
          _loc4_ = _loc2_.contact.GetManifold();
          if (_loc4_.m_localPlaneNormal.x != 0) {
            _loc1_ = this.b2Vect2Point(_loc4_.m_localPlaneNormal);
          }
        }
      }
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- counted and never read, as in the original
      _loc3_++;
      _loc2_ = _loc2_.next;
    }
    this._terrainNormalCache = _loc1_;
    return _loc1_;
  }

  private clearCache(): void {
    this._terrainNormalCache = null;
  }

  private turn(param1: number): void {
    param1 = int(param1);
    if (param1 != this.orientation) {
      this.orientation = param1;
      as(this._sawBlade!.GetShape(), b2CircleShape)!.SetLocalPosition(new b2Vec2(param1 * 1.1, -1.7));
    }
  }

  private alignToTerrain(): void {
    const _loc1_ = this.getTerrainNormal();
    let _loc2_ = Math.atan2(_loc1_.y, _loc1_.x);
    _loc2_ += Math.PI / 2;
    if (_loc2_ > 0.75) {
      _loc2_ = 0.75;
    }
    // -0.755 and -0.75 differ, as in the original.
    if (_loc2_ < -0.755) {
      _loc2_ = -0.75;
    }
    const _loc3_ = this._trunk!.GetAngle();
    const _loc4_ = _loc2_ - _loc3_;
    this._trunk!.SetAngle(_loc3_ + _loc4_ / this._inclinationInertia);
  }

  get target(): Actor | null {
    return this._target;
  }

  set target(param1: Actor | null) {
    this._target = param1;
  }

  get motorSpeed(): number {
    if (!this._motor) {
      return 0;
    }
    return this._motor.GetMotorSpeed();
  }

  get motorAngle(): number {
    if (!this._motor) {
      return 0;
    }
    return this._motor.GetJointAngle();
  }

  override get health(): number {
    return super.health;
  }

  override set health(param1: number) {
    this._health = param1;
  }

  get sawConfig(): SawConfig {
    return this._sawConfig;
  }

  get sawContact(): boolean {
    return this._sawContact;
  }

  get sawContactInfo(): ContactNotification | null {
    return this._sawContactInfo;
  }
}

implement(InsaneSaw, EnemyRobot);
