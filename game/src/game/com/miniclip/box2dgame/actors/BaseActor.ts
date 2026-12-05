// com.miniclip.box2dgame.actors.BaseActor
//
// Trap 20: the constructor calls initialize → createBodies, which subclasses override and which read the
// subclasses' fields. Those subclasses declare such fields without initialisers and set them in preSuper
// (docs/port-conventions.md). EventDispatcher runs the registered code before this constructor's body.
//
// The original's `boxgame` namespace methods (`boxgame::addToWorld` ...) are `boxgame_addToWorld` ...: callable
// from World and WorldContactListener, the only users, and kept apart from public names.
import { int, uint } from '../../../../../flash/as3';
import { EventDispatcher } from '../../../../../flash/events/EventDispatcher';
import { Point } from '../../../../../flash/geom/Point';
import Box2D from '../../../../../vendor/box2dweb/box2d.js';
import type { Gadget } from '../gadgets/Gadget';
import type { ContactNotification } from '../types/ContactNotification';
import { Kinematics } from '../types/Kinematics';
import { PointUtils } from '../utils/PointUtils';
import type { World } from '../World';
import type { Actor } from './Actor';

const { b2Vec2 } = Box2D.Common.Math;
const { b2FilterData } = Box2D.Dynamics;

type b2Body = Box2D.Dynamics.b2Body;

export class BaseActor extends EventDispatcher implements Actor {
  protected _world: World;

  protected _bodies: b2Body[] = [];

  protected _joints: Box2D.Dynamics.Joints.b2Joint[] = [];

  protected _gadgets: Gadget[] = [];

  private _symbolID: string | null = '';

  private _velocity: Point = new Point();

  private _centerOffset: Point = new Point(0, 0);

  protected _health = 100;

  private _inWorld = false;

  private _inited = false;

  protected _kinematics: Kinematics;

  protected _kinematicsIsCached = false;

  constructor(
    param1: World | null,
    param2: Box2D.Dynamics.b2FilterData | null = null,
    param3: string | null = null,
  ) {
    super();
    this._symbolID = param3;
    this.centerOffset = new Point(0, 0);
    if (!param2) {
      param2 = new b2FilterData();
    }
    this._kinematics = new Kinematics();
    if (!param1) {
      throw new Error('A valid World instance must be specified');
    }
    this._world = param1;
    this.initialize(param2);
  }

  step(param1: number): void {
    this.stepGadgets(param1);
    this._kinematicsIsCached = false;
  }

  takeDamage(param1: number): number {
    if (this._health > 0) {
      this._health -= param1;
      this.checkHealth();
    }
    return this._health;
  }

  restoreHealth(param1: number): number {
    this._health = param1;
    return this._health;
  }

  /** final */
  sleep(): void {
    let _loc3_: b2Body;
    const _loc1_ = uint(this._bodies.length);
    let _loc2_ = 0;
    while (_loc2_ < _loc1_) {
      _loc3_ = this._bodies[_loc2_];
      _loc3_.SetAwake(false);
      _loc2_++;
    }
  }

  applyImpulse(param1: Point, param2: Point): void {
    let _loc5_: b2Body;
    const _loc3_ = uint(this._bodies.length);
    let _loc4_ = 0;
    while (_loc4_ < _loc3_) {
      _loc5_ = this._bodies[_loc4_];
      _loc5_.ApplyImpulse(this.point2b2Vect2(param1), this.point2b2Vect2(param2));
      _loc4_++;
    }
  }

  applyForce(param1: Point, param2: Point): void {
    let _loc5_: b2Body;
    const _loc3_ = uint(this._bodies.length);
    let _loc4_ = 0;
    while (_loc4_ < _loc3_) {
      _loc5_ = this._bodies[_loc4_];
      _loc5_.ApplyForce(this.point2b2Vect2(param1), this.point2b2Vect2(param2));
      _loc4_++;
    }
  }

  addBody(param1: b2Body): b2Body {
    param1.SetUserData(this);
    this._bodies.push(param1);
    return param1;
  }

  addJoint(param1: Box2D.Dynamics.Joints.b2Joint): Box2D.Dynamics.Joints.b2Joint {
    this._joints.push(param1);
    return param1;
  }

  protected checkHealth(): void {
    if (this.health <= 0) {
      this._world.removeActor(this);
    }
  }

  protected createBodies(_param1: Box2D.Dynamics.b2FilterData): void {}

  /** final */
  protected clearBodies(): void {
    let _loc3_: b2Body;
    const _loc1_ = int(this._bodies.length);
    let _loc2_ = 0;
    while (_loc2_ < _loc1_) {
      _loc3_ = this._bodies[_loc2_];
      _loc3_.SetUserData(null);
      this._world.world!.DestroyBody(_loc3_);
      _loc2_++;
    }
    this._bodies = [];
  }

  /** final */
  protected clearFixtures(param1: b2Body): void {
    let _loc3_: Box2D.Dynamics.b2Fixture;
    let _loc2_: Box2D.Dynamics.b2Fixture | null = param1.GetFixtureList();
    while (_loc2_) {
      _loc3_ = _loc2_;
      _loc2_ = _loc3_.GetNext();
      param1.DestroyFixture(_loc3_);
    }
  }

  protected addBodiesToWorld(): void {
    let _loc3_: b2Body;
    const _loc1_ = uint(this._bodies.length);
    let _loc2_ = 0;
    while (_loc2_ < _loc1_) {
      _loc3_ = this._bodies[_loc2_];
      _loc3_.SetActive(true);
      _loc2_++;
    }
  }

  protected removeBodiesFromWorld(): void {
    let _loc3_: b2Body;
    const _loc1_ = uint(this._bodies.length);
    let _loc2_ = 0;
    while (_loc2_ < _loc1_) {
      _loc3_ = this._bodies[_loc2_];
      _loc3_.SetActive(false);
      _loc2_++;
    }
  }

  protected onCollision(_param1: ContactNotification): void {}

  protected onAddedToWorld(): void {}

  protected onRemovedFromWorld(): void {}

  /** final */
  b2Vect2Point(param1: Box2D.Common.Math.b2Vec2): Point {
    return new Point(param1.x, param1.y);
  }

  /** final */
  point2b2Vect2(param1: Point): Box2D.Common.Math.b2Vec2 {
    return new b2Vec2(param1.x, param1.y);
  }

  protected stepGadgets(param1: number): void {
    let _loc4_: Gadget;
    const _loc2_ = uint(this._gadgets.length);
    let _loc3_ = 0;
    while (_loc3_ < _loc2_) {
      _loc4_ = this._gadgets[_loc3_];
      _loc4_.step(param1);
      _loc3_++;
    }
  }

  private initialize(param1: Box2D.Dynamics.b2FilterData): void {
    if (!this._inited) {
      this.createBodies(param1);
      this.removeBodiesFromWorld();
      this._inited = true;
    }
  }

  setPosition(param1: Point): void {
    let _loc2_: b2Body;
    if (!PointUtils.isValid(param1)) {
      throw new Error(
        'ERROR. Attempting to call BaseActor::setPosition with an invalid Point (x or y are NaN)',
      );
    }
    if (this._bodies.length > 0) {
      _loc2_ = this._bodies[0];
      _loc2_.SetPosition(this.point2b2Vect2(param1));
    }
  }

  setAngle(param1: number): void {
    let _loc2_: b2Body;
    if (this._bodies.length > 0) {
      _loc2_ = this._bodies[0];
      _loc2_.SetAngle(param1);
    }
  }

  setLinearVelocity(param1: Point): void {
    let _loc4_: b2Body;
    const _loc2_ = uint(this._bodies.length);
    let _loc3_ = 0;
    while (_loc3_ < _loc2_) {
      _loc4_ = this._bodies[_loc3_];
      _loc4_.SetLinearVelocity(this.point2b2Vect2(param1));
      _loc3_++;
    }
  }

  /** final; boxgame::addToWorld */
  boxgame_addToWorld(): void {
    if (this._inWorld) {
      return;
    }
    this.addBodiesToWorld();
    this._inWorld = true;
    this.onAddedToWorld();
  }

  /** final; boxgame::removeFromWorld */
  boxgame_removeFromWorld(): void {
    if (!this._inWorld) {
      return;
    }
    this.removeBodiesFromWorld();
    this._inWorld = false;
    this.onRemovedFromWorld();
  }

  /** final; boxgame::destroy */
  boxgame_destroy(): void {
    this.clearBodies();
    this._inWorld = false;
  }

  /** final; boxgame::notifyCollision */
  boxgame_notifyCollision(param1: ContactNotification): void {
    this.onCollision(param1);
  }

  protected get kinematics(): Kinematics {
    let _loc1_: Box2D.Common.Math.b2Vec2;
    let _loc2_: b2Body;
    if (this._kinematicsIsCached) {
      return this._kinematics;
    }
    if (this._bodies.length > 0) {
      _loc2_ = this._bodies[0];
      _loc1_ = _loc2_.GetPosition();
      this._kinematics.position.x = _loc1_.x;
      this._kinematics.position.y = _loc1_.y;
      _loc1_ = _loc2_.GetLinearVelocity();
      this._kinematics.linearVelocity.x = _loc1_.x;
      this._kinematics.linearVelocity.y = _loc1_.y;
      this._kinematics.angle = _loc2_.GetAngle();
      this._kinematics.angularVelocity = _loc2_.GetAngularVelocity();
    }
    this._kinematicsIsCached = true;
    return this._kinematics;
  }

  get position(): Point {
    return this.kinematics.position;
  }

  get linearVelocity(): Point {
    return this.kinematics.linearVelocity;
  }

  get angularVelocity(): number {
    return this.kinematics.angularVelocity;
  }

  get angle(): number {
    return this.kinematics.angle;
  }

  get active(): boolean {
    let _loc1_: b2Body;
    if (this._bodies.length > 0) {
      _loc1_ = this._bodies[0];
      return _loc1_.IsActive();
    }
    return false;
  }

  set active(param1: boolean) {
    let _loc4_: b2Body;
    const _loc2_ = uint(this._bodies.length);
    let _loc3_ = 0;
    while (_loc3_ < _loc2_) {
      _loc4_ = this._bodies[_loc3_];
      _loc4_.SetActive(param1);
      _loc3_++;
    }
  }

  get world(): World {
    return this._world;
  }

  get health(): number {
    return this._health;
  }

  get symbolID(): string | null {
    return this._symbolID;
  }

  set symbolID(param1: string | null) {
    this._symbolID = param1;
  }

  get centerOffset(): Point {
    return this._centerOffset;
  }

  set centerOffset(param1: Point) {
    this._centerOffset = param1;
  }
}
