// com.miniclip.scrapattack.utils.ExplosionRayCast
import { int, uint } from '../../../../../flash/as3';
import { Point } from '../../../../../flash/geom/Point';
import Box2D from '../../../../../vendor/box2dweb/box2d.js';
import { BodyTypes } from '../../box2dgame/types/BodyTypes';
import { ExplosionResult } from './ExplosionResult';

const { b2CircleShape } = Box2D.Collision.Shapes;
const { b2RayCastInput, b2RayCastOutput } = Box2D.Collision;
const { b2Mat22, b2Transform, b2Vec2 } = Box2D.Common.Math;

export class ExplosionRayCast {
  private _world: Box2D.Dynamics.b2World;

  private _position: Point;

  private _radius = NaN;

  private _fixturesInRange: Box2D.Dynamics.b2Fixture[];

  private _rays = 0;

  constructor(param1: Box2D.Dynamics.b2World, param2: Point, param3: number, param4 = 16) {
    this._world = param1;
    this._position = param2;
    this._radius = param3;
    this._rays = int(param4);
    const _loc5_ = new b2Transform(new b2Vec2(this._position.x, this._position.y), new b2Mat22());
    const _loc6_ = new b2CircleShape(this._radius);
    this._fixturesInRange = [];
    this._world.QueryShape(this.handleQueryCallBack, _loc6_, _loc5_);
  }

  private handleQueryCallBack = (param1: Box2D.Dynamics.b2Fixture): boolean => {
    this._fixturesInRange.push(param1);
    return true;
  };

  explode(): ExplosionResult[] {
    let _loc4_: Box2D.Dynamics.b2Fixture | null = null;
    let _loc5_: Box2D.Dynamics.b2Body | null = null;
    let _loc6_ = NaN;
    let _loc7_ = NaN;
    let _loc8_ = NaN;
    let _loc9_: Point | null = null;
    let _loc10_: Box2D.Common.Math.b2Vec2 | null = null;
    let _loc11_: Box2D.Common.Math.b2Vec2 | null = null;
    let _loc12_: Box2D.Collision.b2RayCastInput | null = null;
    let _loc13_: Box2D.Collision.b2RayCastOutput | null = null;
    let _loc14_ = NaN;
    let _loc15_ = NaN;
    let _loc16_: Box2D.Common.Math.b2Vec2 | null = null;
    let _loc17_: Box2D.Common.Math.b2Vec2 | null = null;
    let _loc18_: Box2D.Dynamics.b2Body | null = null;
    const _loc1_: ExplosionResult[] = [];
    const _loc2_ = uint(this._fixturesInRange.length);
    let _loc3_ = 0;
    while (_loc3_ < _loc2_) {
      _loc4_ = this._fixturesInRange[_loc3_];
      _loc5_ = _loc4_.GetBody();
      if (_loc5_) {
        if (_loc5_.GetType() != BodyTypes.STATIC) {
          _loc6_ = 0;
          while (_loc6_ < Math.PI * 2) {
            _loc7_ = Math.cos(_loc6_);
            _loc8_ = Math.sin(_loc6_);
            _loc9_ = this._position.add(new Point(this._radius * _loc7_, this._radius * _loc8_));
            _loc10_ = new b2Vec2(this._position.x, this._position.y);
            _loc11_ = new b2Vec2(_loc9_.x, _loc9_.y);
            _loc12_ = new b2RayCastInput(_loc10_, _loc11_);
            _loc13_ = new b2RayCastOutput();
            if (_loc4_.GetShape()) {
              _loc4_.RayCast(_loc13_, _loc12_);
            }
            _loc14_ = _loc13_.fraction;
            if (_loc14_ < 1) {
              _loc15_ = (1 - _loc14_) * this._radius * 3;
              _loc16_ = new b2Vec2(_loc15_ * _loc7_, _loc15_ * _loc8_);
              _loc17_ = new b2Vec2(0, 0);
              _loc17_.Add(_loc10_);
              _loc17_.Add(new b2Vec2(this._radius * _loc7_ * _loc14_, this._radius * _loc8_ * _loc14_));
              _loc18_ = _loc4_.GetBody();
              _loc1_.push(new ExplosionResult(_loc18_, _loc16_, _loc17_));
            }
            _loc6_ += (2 * Math.PI) / this._rays;
          }
        }
      }
      _loc3_++;
    }
    return _loc1_;
  }

  implode(): void {}
}
