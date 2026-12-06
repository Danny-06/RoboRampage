// com.miniclip.scrapattack.actors.robome.RoboMe
//
// Trap 20: createBodies runs during BaseActor's constructor, reads _builder and sets the body fields; the
// original sets _builder and _jumpConfig before super(...). All fields are set in preSuper.
// The original declares only a setter for `health`; ActionScript keeps BaseActor's getter, a JavaScript accessor
// with a setter alone would hide it (BaseRobot.checkHealth reads it), so the getter is written out.
import { as, int, preSuper } from '../../../../../../flash/as3';
import { Point } from '../../../../../../flash/geom/Point';
import { getTimer } from '../../../../../../flash/utils/timing';
import Box2D from '../../../../../../vendor/box2dweb/box2d.js';
import { Action } from '../../../box2dgame/actions/Action';
import { Shoot } from '../../../box2dgame/actions/Shoot';
import type { Actor } from '../../../box2dgame/actors/Actor';
import { Projectile } from '../../../box2dgame/actors/Projectile';
import { SoundMessage } from '../../../box2dgame/events/SoundMessage';
import { TextMessage } from '../../../box2dgame/events/TextMessage';
import type { ContactNotification } from '../../../box2dgame/types/ContactNotification';
import { Aim } from '../../actions/Aim';
import { ChangeWeapon } from '../../actions/ChangeWeapon';
import { Duck } from '../../actions/Duck';
import { JetPackAction } from '../../actions/JetPackAction';
import { AwardsManager } from '../../awards/AwardsManager';
import type { JumpConfig } from '../../configs/JumpConfig';
import type { MotionConfig } from '../../configs/MotionConfig';
import type { CharacterController } from '../../controllers/CharacterController';
import { RobotState } from '../../fsm/RobotState';
import { Bullet } from '../../gadgets/Bullet';
import type { JetPack } from '../../gadgets/JetPack';
import type { UpgradeableGun } from '../../gadgets/UpgradeableGun';
import { ScrapAttackAudio } from '../../sound/ScrapAttackAudio';
import { CategoryBits } from '../../utils/CategoryBits';
import { CageActor } from '../CageActor';
import { LandRobot } from '../LandRobot';
import { RoboMeDefeated } from '../robomedefeated/RoboMeDefeated';
import type { RoboMeBuilder } from './RoboMeBuilder';
import type { RoboMeStateMachine } from './RoboMeStateMachine';
import { Ducking } from './states/Ducking';
import { Jumping } from './states/Jumping';
import { Running } from './states/Running';
import { Standing } from './states/Standing';

const { b2Vec2 } = Box2D.Common.Math;
const { b2FilterData } = Box2D.Dynamics;

type b2Body = Box2D.Dynamics.b2Body;

export class RoboMe extends LandRobot {
  // A constant in the original (private const); set in preSuper with the other fields.
  private BULLET_DODGER_MILISECONDS!: number;

  protected _legs!: b2Body | null;

  protected _trunk!: b2Body | null;

  protected _motor!: Box2D.Dynamics.Joints.b2RevoluteJoint | null;

  protected _jetpack!: JetPack | null;

  private _weapon!: UpgradeableGun | null;

  private _inventory!: UpgradeableGun[];

  private _fsm!: RoboMeStateMachine | null;

  private _jumpConfig!: JumpConfig | null;

  protected _controller!: CharacterController | null;

  private _builder!: RoboMeBuilder | null;

  private _headFixture!: Box2D.Dynamics.b2Fixture | null;

  private _lastHitTimestamp!: number;

  private _done!: boolean;

  immortal!: boolean;

  constructor(
    param1: RoboMeBuilder,
    param2: CharacterController,
    param3: MotionConfig,
    param4: JumpConfig,
    param5: RoboMeStateMachine,
  ) {
    preSuper(new.target, (self) => {
      self.BULLET_DODGER_MILISECONDS = 120000;
      self._legs = null;
      self._trunk = null;
      self._motor = null;
      self._jetpack = null;
      self._weapon = null;
      self._inventory = [];
      self._fsm = null;
      self._jumpConfig = null;
      self._controller = null;
      self._builder = null;
      self._headFixture = null;
      self._lastHitTimestamp = NaN;
      self._done = false;
      self.immortal = false;
      self._builder = param1;
      self._jumpConfig = param4;
    });
    const _loc6_ = new b2FilterData();
    _loc6_.categoryBits = CategoryBits.HERO;
    _loc6_.maskBits = CategoryBits.ALL - CategoryBits.HERO_AMMO;
    super(param1.world, param3, _loc6_);
    this.symbolID = 'RoboMe';
    this._fsm = param5;
    this._fsm.setOwner(this);
    this._fsm.changeToJumping();
    this._controller = param2;
    this._controller.setCharacter(this);
    this._inventory = this._builder!.getInventory(this);
    this.selectWeapon(0);
    this.resetLastHitTimestamp();
  }

  destroy(): void {
    this._legs = null;
    this._trunk = null;
    this._motor = null;
    this._jetpack = null;
    this._weapon = null;
    this._fsm = null;
    this._jumpConfig = null;
    this._builder = null;
    this._headFixture = null;
  }

  override step(param1: number): void {
    if (this._controller) {
      this._controller.step(param1);
    }
    super.step(param1);
    this._fsm!.update();
    const _loc2_ = int(getTimer());
    const _loc3_ = _loc2_ - this._lastHitTimestamp;
    if (_loc3_ > this.BULLET_DODGER_MILISECONDS) {
      if (this._health > 0) {
        this._world.giveAward(AwardsManager.AWARD_BULLET_DODGER);
      }
      this._lastHitTimestamp = _loc2_;
    }
  }

  override takeDamage(param1: number): number {
    if (param1 > 0) {
      this._hit = true;
      this.resetLastHitTimestamp();
    }
    const _loc2_ = this._health;
    const _loc3_ = super.takeDamage(param1);
    if (_loc2_ > 1000 && _loc3_ <= 1000) {
      this._world.requestSoundEffect(ScrapAttackAudio.VOICE_ENERGY_LOW);
      this._world.requestMessage(new TextMessage(2, 'ENERGY LOW', ''));
    }
    return _loc3_;
  }

  protected override checkHealth(): void {
    if (this.immortal) {
      if (this._health <= 0) {
        this._world.requestMessage(new TextMessage(5, 'RE-BIRTH!', ''));
        this.restoreHealth(5000);
      }
    } else {
      super.checkHealth();
    }
  }

  resetLastHitTimestamp(): void {
    this._lastHitTimestamp = getTimer();
  }

  override restoreHealth(param1: number): number {
    if (this._health <= 1000) {
      this._world.giveAward(AwardsManager.AWARD_CLOSE_CALL);
    }
    return super.restoreHealth(param1);
  }

  override performAction(param1: Action): void {
    let _loc2_ = 0;
    let _loc3_ = false;
    switch (param1.id) {
      case ChangeWeapon.CHANGE_WEAPON:
        _loc2_ = as(param1, ChangeWeapon)!.offset;
        this.changeWeapon(_loc2_);
        break;
      case Aim.AIM:
        this.aim(as(param1, Aim)!.target!);
        break;
      case Action.WALK:
        this.walk(param1.orientation * this.motionConfig.walkSpeed);
        break;
      case Action.JUMP:
        this.jump(new Point(0, -this.jumpConfig!.speed));
        break;
      case Duck.DUCK:
        this.duck();
        break;
      case Action.STAND:
        this.stand();
        break;
      case Action.STOP_SHOOTING:
        this.stopShooting();
        break;
      case Action.SHOOT:
        this.shoot(as(param1, Shoot)!.target!);
        break;
      case JetPackAction.JETPACK:
        _loc3_ = as(param1, JetPackAction)!.activated;
        this._jetpack!.activate(_loc3_);
    }
  }

  debugUpgradeWeapon(param1: number, param2: number): void {
    param1 = int(param1);
    param2 = int(param2);
    if (param1 <= this._inventory.length - 1) {
      this._inventory[param1].upgradeToLevel(param2);
    }
  }

  enableWeapon(param1: number): void {
    param1 = int(param1);
    if (param1 <= this._inventory.length - 1) {
      this._inventory[param1].upgradeToLevel(1);
    }
  }

  upgradeWeapon(param1 = -1): boolean {
    param1 = int(param1);
    let _loc3_: UpgradeableGun;
    let _loc4_ = 0;
    let _loc5_: string;
    let _loc2_ = false;
    if (param1 == -1) {
      param1 = this._inventory.indexOf(this._weapon!);
    }
    if (param1 <= this._inventory.length - 1) {
      _loc3_ = this._inventory[param1];
      _loc4_ = _loc3_.upgradeLevel + 1;
      _loc2_ = _loc3_.upgradeToLevel(_loc4_);
      _loc5_ = _loc3_.symbolID;
      if (_loc5_ == 'MachineGun') {
        _loc5_ = 'Minigun';
      }
      if (_loc4_ == 1) {
        this._world.requestMessage(new TextMessage(2, _loc5_, ''));
        this._world.requestMessage(
          new SoundMessage(SoundMessage.SOUND, 0, 'Voice' + _loc3_.symbolID, 0, 500),
        );
      } else if (_loc4_ < 4) {
        this._world.requestMessage(new TextMessage(2, _loc5_ + ' upgrade', ''));
        this._world.requestMessage(
          new SoundMessage(SoundMessage.SOUND, 0, 'Voice' + _loc3_.symbolID + 'Upgrade', 0, 500),
        );
      }
    }
    return _loc2_;
  }

  private changeWeapon(param1: number): void {
    param1 = int(param1);
    let _loc2_ = this.activeInventory.indexOf(this._weapon!);
    _loc2_ += param1;
    if (_loc2_ < 0) {
      _loc2_ = this.activeInventory.length - 1;
    }
    if (_loc2_ > this.activeInventory.length - 1) {
      _loc2_ = 0;
    }
    const _loc3_ = this.activeInventory[_loc2_];
    const _loc4_ = this.inventory.indexOf(_loc3_);
    this.selectWeapon(_loc4_);
  }

  selectWeapon(param1: number): void {
    param1 = int(param1);
    let _loc3_ = 0;
    const _loc2_ = this.inventory[param1];
    if (Boolean(this._weapon) && this._weapon == _loc2_) {
      return;
    }
    if (_loc2_.upgradeLevel > 0) {
      if (this._weapon) {
        this._weapon.switchToAnotherWeapon();
      }
      // indexOf(null) on a list of gadgets is -1, as in ActionScript.
      _loc3_ = this._gadgets.indexOf(this._weapon!);
      if (_loc3_ >= 0) {
        this._gadgets.splice(_loc3_, 1);
      }
      this._gadgets.push(_loc2_);
      this._weapon = _loc2_;
      this._weapon.switchToThisWeapon();
    }
  }

  protected override isOnGround(): boolean {
    let _loc3_: Actor | null;
    let _loc1_ = false;
    let _loc2_ = this._legs!.GetContactList();
    while (_loc2_) {
      // Actor is an interface without a runtime value; body user data is always an actor or null.
      _loc3_ = (_loc2_.other.GetUserData() as Actor | null) ?? null;
      if (!(_loc3_ instanceof Projectile) && !(_loc3_ instanceof CageActor) && _loc2_.contact.IsTouching()) {
        _loc1_ = true;
      }
      _loc2_ = _loc2_.next;
    }
    return _loc1_;
  }

  protected override createBodies(param1: Box2D.Dynamics.b2FilterData): void {
    this._trunk = this._builder!.getTrunk(param1);
    this.addBody(this._trunk);
    this._legs = this._builder!.getLegs(param1);
    this.addBody(this._legs);
    this._motor = this._builder!.getMotor(this._trunk, this._legs);
    this.addJoint(this._motor!);
    this._jetpack = this._builder!.getJetPack();
    this._jetpack.attachTo(this);
    this._gadgets.push(this._jetpack);
    this._headFixture = this._builder!.getHeadFromBody(this._trunk);
  }

  protected duck(): void {
    this._fsm!.changeToDucking();
    this._motor!.SetMotorSpeed(0);
    this._legs!.SetActive(false);
    this._done = false;
  }

  protected stand(): void {
    this._legs!.SetActive(true);
    if (this._fsm!.currentState instanceof Running || this._fsm!.currentState instanceof Ducking) {
      this._fsm!.changeToStanding();
    }
    this._motor!.SetMotorSpeed(0);
  }

  protected aim(param1: Point): void {
    const _loc2_ = param1.x - this.weapon!.position.x - this.position.x;
    const _loc3_ = param1.y - this.weapon!.position.y - this.position.y;
    this._weapon!.angle = Math.atan2(_loc3_, _loc2_);
    this._weapon!.target = param1;
  }

  protected override walk(param1: number): void {
    let _loc2_ = 0;
    if (this._fsm!.currentState instanceof Ducking || this._fsm!.currentState instanceof Standing) {
      this._fsm!.changeToRunning();
      _loc2_ = 0;
    }
    if (this._fsm!.currentState instanceof Running) {
      this._motor!.SetMotorSpeed(param1 * this.motionConfig.wheelRatio);
      _loc2_ = 0;
    } else if (this._fsm!.currentState instanceof Jumping) {
      _loc2_ = this.jumpConfig!.airwalkRatio;
    }
    if (_loc2_ != 0) {
      this.applyImpulse(new Point(param1 * _loc2_, 0), this.position);
    }
    this.limitHorizontalSpeed(this.motionConfig.speedLimit);
  }

  protected jump(param1: Point): boolean {
    this._fsm!.changeToJumping();
    if (!this.onGround) {
      return false;
    }
    this._jetpack!.topUp();
    const _loc2_ = this._trunk!.GetLinearVelocity();
    this._trunk!.SetLinearVelocity(new b2Vec2(_loc2_.x, param1.y));
    return true;
  }

  protected shoot(param1: Point): void {
    this.aim(param1);
    this._weapon!.activate(param1);
  }

  protected override onCollision(param1: ContactNotification): void {
    super.onCollision(param1);
    if (param1.actorB instanceof Bullet) {
      this._world.requestSoundEffect(ScrapAttackAudio.ROBO_ME_HURT_01);
    }
  }

  override preventTerrainTunneling(_param1: number): void {}

  protected stopShooting(): void {
    this._weapon!.stopShooting();
  }

  protected override onExplosion(): void {
    super.onExplosion();
    this.stopShooting();
    this._jetpack!.activate(false);
    const _loc1_ = new RoboMeDefeated(this.world, this.position.clone());
    this._world.addActor(_loc1_);
  }

  get weapon(): UpgradeableGun | null {
    return this._weapon;
  }

  get currentState(): RobotState | null {
    return as(this._fsm!.currentState, RobotState);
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

  override setPosition(param1: Point): void {
    this._trunk!.SetPosition(new b2Vec2(param1.x, param1.y - 0.6));
    if (this._legs) {
      this._legs.SetPosition(new b2Vec2(param1.x, param1.y - 0.6));
    }
  }

  get jetpack(): JetPack | null {
    return this._jetpack;
  }

  get jumpConfig(): JumpConfig | null {
    return this._jumpConfig;
  }

  get buildScale(): number {
    return this._builder!.scale;
  }

  override get health(): number {
    return super.health;
  }

  override set health(param1: number) {
    this._health = param1;
  }

  get inventory(): UpgradeableGun[] {
    return this._inventory;
  }

  get activeInventory(): UpgradeableGun[] {
    let _loc4_: UpgradeableGun;
    const _loc1_: UpgradeableGun[] = [];
    const _loc2_ = this._inventory.length;
    let _loc3_ = 0;
    while (_loc3_ < _loc2_) {
      _loc4_ = this._inventory[_loc3_];
      if (_loc4_.upgradeLevel > 0) {
        _loc1_.push(_loc4_);
      }
      _loc3_++;
    }
    return _loc1_;
  }
}
