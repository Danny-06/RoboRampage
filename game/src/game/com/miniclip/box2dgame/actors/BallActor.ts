// com.miniclip.box2dgame.actors.BallActor
import { preSuper } from '../../../../../flash/as3';
import { Point } from '../../../../../flash/geom/Point';
import Box2D from '../../../../../vendor/box2dweb/box2d.js';
import { BodyTypes } from '../types/BodyTypes';
import { Material } from '../types/Material';
import type { World } from '../World';
import { BaseActor } from './BaseActor';

const { b2CircleShape } = Box2D.Collision.Shapes;
const { b2BodyDef, b2FixtureDef } = Box2D.Dynamics;

export class BallActor extends BaseActor {
  // Read by createBodies during BaseActor's constructor: set in preSuper (trap 20).
  private _position!: Point;

  private _radius!: number;

  private _material!: Material;

  constructor(param1: World | null, param2: Point | null, param3 = 1, param4: Material | null = null) {
    if (!param2) {
      param2 = new Point(0, 0);
    }
    const position = param2;
    if (!param4) {
      param4 = new Material();
    }
    const material = param4;
    preSuper(new.target, (self) => {
      self._position = position;
      self._radius = param3;
      self._material = material;
    });
    super(param1);
  }

  protected override createBodies(param1: Box2D.Dynamics.b2FilterData): void {
    const _loc2_ = new b2BodyDef();
    _loc2_.position.Set(this._position.x, this._position.y);
    if (this._material.density > 0) {
      _loc2_.type = BodyTypes.DYNAMIC;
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
}
