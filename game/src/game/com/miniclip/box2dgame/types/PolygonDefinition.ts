// com.miniclip.box2dgame.types.PolygonDefinition
import { int, uint } from '../../../../../flash/as3';
import { Point } from '../../../../../flash/geom/Point';
import Box2D from '../../../../../vendor/box2dweb/box2d.js';
import { FixtureDefinition } from './FixtureDefinition';
import { Material } from './Material';

const { b2PolygonShape } = Box2D.Collision.Shapes;
const { b2Vec2 } = Box2D.Common.Math;

export class PolygonDefinition extends FixtureDefinition {
  private _initialVertices: Point[] | null = null;

  constructor(param1: Point[] | null = null, param2: Material | null = null) {
    super();
    if (!param1) {
      return;
    }
    if (!param2) {
      param2 = new Material();
    }
    this._initialVertices = param1;
    const _loc3_ = uint(param1.length);
    const _loc4_ = new b2PolygonShape();
    const _loc5_: Box2D.Common.Math.b2Vec2[] = [];
    let _loc6_ = 0;
    while (_loc6_ < _loc3_) {
      if (!(param1[_loc6_] instanceof Point)) {
        // eslint-disable-next-line @typescript-eslint/only-throw-error -- the original throws a String
        throw '[PolygonDefinition] Error. Expecting Point objects in initial_vertices parameter.';
      }
      _loc5_.push(new b2Vec2(param1[_loc6_].x, param1[_loc6_].y));
      _loc6_++;
    }
    _loc4_.SetAsArray(_loc5_, _loc3_);
    this.shape = _loc4_;
    this.material = param2;
  }

  getVerticesInBody(param1: Box2D.Dynamics.b2Body): Point[] {
    let _loc7_: Point;
    let _loc8_: Point;
    const _loc2_: Point[] = [];
    const _loc3_ = param1.GetAngle();
    const _loc4_ = new Point(param1.GetPosition().x, param1.GetPosition().y);
    const _loc5_ = uint(this._initialVertices!.length);
    let _loc6_ = 0;
    while (_loc6_ < _loc5_) {
      _loc7_ = this._initialVertices![_loc6_];
      _loc8_ = this.rotatePoint(_loc7_, _loc3_);
      _loc2_.push(_loc8_.add(_loc4_));
      _loc6_++;
    }
    return _loc2_;
  }

  private getIndexes(param1: number, param2: number, param3: number): number[] {
    let _loc5_ = 0;
    const _loc4_: number[] = [];
    if (param2 >= param1 || param3 >= param1 || param2 == param3) {
      // eslint-disable-next-line @typescript-eslint/only-throw-error -- the original throws a String
      throw 'getIndexes: ' + param1 + ', ' + param2 + ', ' + param3;
    }
    if (param2 < param3) {
      _loc5_ = int(param2);
      while (_loc5_ <= param3) {
        _loc4_.push(_loc5_);
        _loc5_++;
      }
    } else {
      _loc5_ = int(param2);
      while (_loc5_ < param1) {
        _loc4_.push(_loc5_);
        _loc5_++;
      }
      _loc5_ = 0;
      while (_loc5_ <= param3) {
        _loc4_.push(_loc5_);
        _loc5_++;
      }
    }
    return _loc4_;
  }

  private rotatePoint(param1: Point, param2: number): Point {
    const _loc3_ = param1.length;
    const _loc4_ = Math.atan2(param1.y, param1.x);
    const _loc5_ = _loc4_ + param2;
    return new Point(_loc3_ * Math.cos(_loc5_), _loc3_ * Math.sin(_loc5_));
  }

  override toString(): string {
    return '[PolygonDefinition ' + String(this._initialVertices) + ']';
  }

  get initialVertices(): Point[] | null {
    return this._initialVertices;
  }
}
