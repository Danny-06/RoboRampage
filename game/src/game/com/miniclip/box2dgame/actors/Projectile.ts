// com.miniclip.box2dgame.actors.Projectile
import { preSuper } from '../../../../../flash/as3';
import { Point } from '../../../../../flash/geom/Point';
import Box2D from '../../../../../vendor/box2dweb/box2d.js';
import type { ContactNotification } from '../types/ContactNotification';
import { Material } from '../types/Material';
import { BodyUtils } from '../utils/BodyUtils';
import type { World } from '../World';
import { BaseActor } from './BaseActor';

const { b2CircleShape } = Box2D.Collision.Shapes;
const { b2Body, b2BodyDef, b2FixtureDef } = Box2D.Dynamics;

export class Projectile extends BaseActor {
  // Overrides createBodies, which BaseActor's constructor calls: every field is set in preSuper (trap 20).
  protected _position!: Point;

  protected _initialVelocity!: Point;

  private _compensateGravity!: boolean;

  private _ricochet!: boolean;

  private _damagePoints!: number;

  private _damageInflicted!: number;

  protected _material!: Material;

  protected _filterData!: Box2D.Dynamics.b2FilterData | null;

  protected _lifeSpan!: number;

  protected _elapsed!: number;

  protected _radius!: number;

  protected _damageAlreadyApplied!: boolean;

  private _collisionInfo!: ContactNotification | null;

  constructor(
    param1: World | null,
    param2: Point | null = null,
    param3: Point | null = null,
    param4 = true,
    param5 = false,
    param6: Material | null = null,
    param7: Box2D.Dynamics.b2FilterData | null = null,
    param8 = 0.1,
  ) {
    if (!param6) {
      param6 = new Material(0, 0, 10);
    }
    const material = param6;
    if (!param2) {
      param2 = new Point();
    }
    const position = param2;
    if (!param3) {
      param3 = new Point();
    }
    const velocity = param3;
    preSuper(new.target, (self) => {
      self._damagePoints = NaN;
      self._damageInflicted = 0;
      self._filterData = null;
      self._lifeSpan = -1;
      self._elapsed = 0;
      self._damageAlreadyApplied = false;
      self._collisionInfo = null;
      self._radius = param8;
      self._material = material;
      self._position = position;
      self._initialVelocity = velocity;
      self._compensateGravity = param4;
      self._ricochet = param5;
    });
    super(param1, param7);
  }

  override step(param1: number): void {
    let _loc2_: BodyUtils;
    super.step(param1);
    if (Boolean(this._bodies[0]) && this._compensateGravity) {
      _loc2_ = new BodyUtils();
      _loc2_.compensateGravity(this._bodies[0], param1);
    }
    if (this._lifeSpan > 0 && this._elapsed > this._lifeSpan) {
      this.onTerminate();
    }
    this._elapsed += param1;
  }

  protected onTerminate(): void {
    this._world.destroyActor(this);
  }

  protected onExplode(): void {}

  protected override createBodies(param1: Box2D.Dynamics.b2FilterData): void {
    this._filterData = param1;
    const _loc2_ = new b2BodyDef();
    _loc2_.position.Set(this._position.x, this._position.y);
    if (this._material.density > 0) {
      _loc2_.type = b2Body.b2_dynamicBody;
    }
    const _loc3_ = new b2FixtureDef();
    _loc3_.density = this._material.density;
    _loc3_.friction = this._material.friction;
    _loc3_.restitution = this._material.restitution;
    _loc3_.shape = new b2CircleShape(this._radius);
    _loc3_.filter = param1;
    const _loc4_ = this._world.world!.CreateBody(_loc2_);
    _loc4_.CreateFixture(_loc3_);
    this.addBody(_loc4_);
  }

  protected override onCollision(param1: ContactNotification): void {
    if (!this._ricochet) {
      this._world.destroyActor(this);
      this._collisionInfo = param1;
    }
  }

  clone(): Projectile {
    const _loc1_ = new Projectile(
      this._world,
      this.position,
      this.linearVelocity,
      this.compensateGravity,
      this.ricochet,
      this._material,
      this._filterData,
    );
    _loc1_.damagePoints = this.damagePoints;
    _loc1_.symbolID = this.symbolID;
    return _loc1_;
  }

  override setLinearVelocity(param1: Point): void {
    super.setLinearVelocity(param1);
    this._initialVelocity = param1;
  }

  giveDamage(param1: BaseActor): void {
    if (this._damageAlreadyApplied == false) {
      param1.takeDamage(this._damagePoints);
      this._damageInflicted += this._damagePoints;
      this._damageAlreadyApplied = true;
    }
  }

  get compensateGravity(): boolean {
    return this._compensateGravity;
  }

  set compensateGravity(param1: boolean) {
    this._compensateGravity = param1;
  }

  get ricochet(): boolean {
    return this._ricochet;
  }

  set ricochet(param1: boolean) {
    this._ricochet = param1;
  }

  get damagePoints(): number {
    return this._damagePoints;
  }

  set damagePoints(param1: number) {
    this._damagePoints = param1;
  }

  get damageInflicted(): number {
    return this._damageInflicted;
  }

  get lifeSpan(): number {
    return this._lifeSpan;
  }

  set lifeSpan(param1: number) {
    this._lifeSpan = param1;
  }

  get collisionInfo(): ContactNotification | null {
    return this._collisionInfo;
  }
}
