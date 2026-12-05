// com.miniclip.terraingame.utils.terrainblender.Box2DTerrainBlender
import { int, uint } from '../../../../../../flash/as3';
import { Point } from '../../../../../../flash/geom/Point';
import Box2D from '../../../../../../vendor/box2dweb/box2d.js';
import type { Actor } from '../../../box2dgame/actors/Actor';
import { AABB } from '../../types/AABB';
import type { TerrainSurface } from '../../types/TerrainSurface';

const { b2Vec2 } = Box2D.Common.Math;

export class Box2DTerrainBlender {
  private _surface: TerrainSurface;

  private _protected: Actor | null = null;

  private _originalSurface: TerrainSurface | null = null;

  private _gap = NaN;

  private _offset: Point;

  constructor(param1: TerrainSurface, param2: Point | null = null) {
    if (!param2) {
      param2 = new Point(0, 0);
    }
    this._offset = param2;
    this._surface = param1;
    this._gap = param1.gridH;
  }

  protect(param1: Actor | null): void {
    this._protected = param1;
  }

  blend(param1: Box2D.Dynamics.b2Fixture[]): boolean {
    if (this._protected) {
      return this.blendProtecting(param1);
    }
    this.blendFixtures(param1);
    return true;
  }

  private blendFixtures(param1: Box2D.Dynamics.b2Fixture[]): void {
    const _loc2_ = this.getNodesToAdd(param1);
    this.addNodes(_loc2_);
    this.preventLongSegments();
  }

  private preventLongSegments(): void {
    let _loc2_ = NaN;
    let _loc5_ = NaN;
    let _loc6_ = NaN;
    const _loc1_ = 1;
    const nodes = this._surface.surfaceNodes;
    const _loc3_ = uint(nodes.length);
    let _loc4_ = 1;
    while (_loc4_ < _loc3_) {
      _loc5_ = nodes[_loc4_];
      _loc6_ = nodes[_loc4_ - 1];
      _loc2_ = _loc5_ - _loc6_;
      if (Math.abs(_loc2_) > _loc1_) {
        if (_loc2_ > 0) {
          nodes[_loc4_] -= _loc1_;
        }
        if (_loc2_ < 0) {
          nodes[_loc4_ - 1] -= _loc1_;
        }
      }
      _loc4_++;
    }
    _loc4_ = int(_loc3_ - 2);
    while (_loc4_ >= 0) {
      _loc5_ = nodes[_loc4_];
      _loc6_ = nodes[_loc4_ + 1];
      _loc2_ = _loc5_ - _loc6_;
      if (Math.abs(_loc2_) > _loc1_) {
        if (_loc2_ > 0) {
          nodes[_loc4_] -= _loc1_;
        }
        if (_loc2_ < 0) {
          nodes[_loc4_ + 1] -= _loc1_;
        }
      }
      _loc4_--;
    }
  }

  private getNodesToAdd(param1: Box2D.Dynamics.b2Fixture[]): Box2D.Common.Math.b2Vec2[] {
    let _loc5_ = 0;
    let _loc6_ = 0;
    let _loc7_ = 0;
    let _loc9_: Box2D.Dynamics.b2Fixture;
    let _loc10_: Box2D.Collision.Shapes.b2Shape;
    let _loc11_: Box2D.Common.Math.b2Transform;
    let _loc12_: AABB;
    let _loc17_ = NaN;
    let _loc18_ = NaN;
    let _loc20_: Box2D.Common.Math.b2Vec2 | null = null;
    let _loc21_: Box2D.Common.Math.b2Vec2 | null = null;
    let _loc23_ = false;
    let _loc24_: Box2D.Common.Math.b2Vec2;
    const _loc2_: Box2D.Common.Math.b2Vec2[] = [];
    const _loc3_ = this._surface.gridH;
    const _loc4_ = this._surface.gridV;
    const _loc8_ = new AABB();
    _loc7_ = uint(param1.length);
    _loc5_ = 0;
    while (_loc5_ < _loc7_) {
      _loc9_ = param1[_loc5_];
      _loc10_ = _loc9_.GetShape();
      _loc11_ = _loc9_.GetBody().GetTransform();
      _loc12_ = new AABB();
      _loc10_.ComputeAABB(_loc12_, _loc11_);
      _loc8_.union(_loc12_);
      _loc5_++;
    }
    const _loc13_ = this._surface.snapToHorizontalGrid(_loc8_.lowerBound.x);
    const _loc14_ = this._surface.snapToHorizontalGrid(_loc8_.upperBound.x);
    const _loc15_ = this._surface.snapToVerticalGrid(_loc8_.lowerBound.y);
    const _loc16_ = this._surface.snapToVerticalGrid(_loc8_.upperBound.y);
    let _loc19_ = true;
    _loc17_ = _loc13_;
    while (_loc17_ <= _loc14_) {
      _loc18_ = _loc15_ - _loc4_;
      _loc19_ = false;
      _loc6_ = 0;
      while (!_loc19_ && _loc18_ <= _loc16_) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars -- counted and never read, as in the original
        _loc6_++;
        if (_loc20_) {
          _loc21_ = _loc20_.Copy();
        }
        _loc20_ = new b2Vec2(_loc17_, _loc18_);
        _loc23_ = false;
        _loc5_ = 0;
        while (_loc5_ < _loc7_) {
          _loc9_ = param1[_loc5_];
          _loc10_ = _loc9_.GetShape();
          _loc11_ = _loc9_.GetBody().GetTransform();
          if (_loc10_.TestPoint(_loc11_, _loc20_)) {
            _loc23_ = true;
          }
          _loc5_++;
        }
        if (_loc23_) {
          _loc19_ = true;
          // As the original: _loc21_ is null if the very first point tested is inside (TypeError in both).
          _loc24_ = new b2Vec2(_loc21_!.x - this._offset.x, _loc21_!.y - this._offset.y);
          _loc2_.push(_loc24_);
        } else if (_loc18_ == _loc16_) {
          _loc24_ = new b2Vec2(_loc20_.x - this._offset.x, _loc20_.y - this._offset.y);
          _loc2_.push(_loc24_);
        }
        _loc18_ += _loc4_;
      }
      _loc17_ += _loc3_;
    }
    return _loc2_;
  }

  private addNodes(param1: Box2D.Common.Math.b2Vec2[]): void {
    let _loc3_: Point;
    let _loc4_: Point;
    let _loc5_ = NaN;
    let _loc6_: Point;
    let _loc7_: Point;
    let _loc8_ = 0;
    let _loc9_: Point;
    let _loc10_ = 0;
    const _loc2_ = this._surface.gridH;
    if (param1.length > 0) {
      _loc3_ = new Point(param1[0].x, param1[0].y);
      _loc4_ = new Point(param1[param1.length - 1].x, param1[param1.length - 1].y);
      _loc5_ = _loc2_ * 6;
      _loc6_ = new Point(_loc3_.x - _loc5_, this._surface.getElevationAt(_loc3_.x - _loc5_));
      _loc7_ = new Point(_loc4_.x + _loc5_, this._surface.getElevationAt(_loc4_.x + _loc5_));
      // As the original: _loc6_ and _loc7_ are worked out and not used.
      if (_loc6_.y <= _loc3_.y) {
        _loc6_ = _loc3_;
      }
      if (_loc7_.y <= _loc4_.y) {
        _loc7_ = _loc4_;
      }
      _loc8_ = uint(param1.length);
      _loc10_ = 0;
      while (_loc10_ < _loc8_) {
        _loc9_ = new Point(param1[_loc10_].x, param1[_loc10_].y);
        this._surface.addNode(_loc9_.x, _loc9_.y, true);
        _loc10_++;
      }
    }
  }

  private blendProtecting(param1: Box2D.Dynamics.b2Fixture[]): boolean {
    let _loc4_ = NaN;
    let _loc5_ = NaN;
    let _loc6_ = NaN;
    let _loc7_ = false;
    let _loc8_ = false;
    const _loc2_ = 1;
    let _loc3_ = true;
    if (this._protected) {
      this._originalSurface = this._surface;
      this._surface = this._surface.clone();
    }
    this.blendFixtures(param1);
    if (this._protected) {
      _loc4_ = this._surface.getElevationAt(this._protected.position.x);
      _loc5_ = this._surface.getElevationAt(this._protected.position.x - 0.7);
      _loc6_ = this._surface.getElevationAt(this._protected.position.x + 0.7);
      _loc3_ = this._protected.position.y - this._offset.y - _loc4_ < _loc2_;
      _loc7_ = this._protected.position.y - this._offset.y - _loc5_ < _loc2_;
      _loc8_ = this._protected.position.y - this._offset.y - _loc6_ < _loc2_;
      if (_loc3_ && _loc7_ && _loc8_) {
        this._originalSurface!.cloneNodes(this._surface);
      } else {
        _loc3_ = false;
      }
    }
    return _loc3_;
  }
}
