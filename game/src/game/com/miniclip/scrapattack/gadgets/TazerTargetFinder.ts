// com.miniclip.scrapattack.gadgets.TazerTargetFinder
//
// Finds what the tazer's rays connect: the nearest enemy in front of the gun (or very close), then up to four more,
// each the nearest one to the first enemy (and then to those) that the remaining reach allows. Each ray is a
// TazerRay actor in the world, kept while it connects the same two actors. The `Vector.<TazerRay>` of MAX_RAYS
// starts as five nulls. `x is EnemyRobot` is an interface test (isA).
import { isA } from '../../../../../flash/as3';
import { Point } from '../../../../../flash/geom/Point';
import type { Actor } from '../../box2dgame/actors/Actor';
import type { CharacterActor } from '../../box2dgame/actors/CharacterActor';
import { EnemyRobot } from '../actors/EnemyRobot';
import { TazerRay } from './TazerRay';

export class TazerTargetFinder {
  static readonly MAX_RAYS = 5;

  private _owner: CharacterActor;

  private _rays: (TazerRay | null)[];

  private _targets: Actor[] = [];

  private _targetHitByRay: boolean[] = [];

  private _usedRays = 0;

  private _gunReach: number;

  private _tooCloseToMiss: number;

  constructor(param1: CharacterActor, param2 = 30) {
    this._gunReach = 250 / param2;
    this._tooCloseToMiss = 150 / param2;
    this._owner = param1;
    this._rays = new Array<TazerRay | null>(TazerTargetFinder.MAX_RAYS).fill(null);
  }

  private getTargetsList(): void {
    let _loc3_: Actor;
    this._targets = [];
    this._targetHitByRay = [];
    const actors = this._owner.world.actors!;
    const _loc1_ = actors.length;
    let _loc2_ = 0;
    while (_loc2_ < _loc1_) {
      _loc3_ = actors[_loc2_];
      if (isA(_loc3_, EnemyRobot)) {
        this._targets.push(_loc3_);
        this._targetHitByRay.push(false);
      }
      _loc2_++;
    }
  }

  stepRays(param1: Point, param2: Point, param3: number): void {
    let _loc4_ = NaN;
    let _loc5_: Point;
    let _loc6_ = 0;
    if (this._usedRays >= 1) {
      const first = this._rays[0]!;
      if (first.endTargetActor == null) {
        _loc4_ = Math.atan2(param2.y, param2.x);
        first.rayRotation = _loc4_;
        first.rayLength = this._gunReach;
      } else {
        const end = first.endTargetActor;
        _loc5_ = new Point(
          end.position.x + end.centerOffset.x - (this._owner.position.x + param1.x),
          end.position.y + end.centerOffset.y - (this._owner.position.y + param1.y),
        );
        _loc4_ = Math.atan2(_loc5_.y, _loc5_.x);
        first.rayLength = _loc5_.length;
        first.rayRotation = _loc4_;
        end.world.damageActor(end, param3);
      }
      first.startTargetOffset = param1;
      _loc6_ = 1;
      while (_loc6_ < this._usedRays) {
        const ray = this._rays[_loc6_]!;
        const end = ray.endTargetActor!;
        const start = ray.startTargetActor!;
        _loc5_ = new Point(
          end.position.x + end.centerOffset.x - (start.position.x + start.centerOffset.x),
          end.position.y + end.centerOffset.y - (start.position.y + start.centerOffset.y),
        );
        _loc4_ = Math.atan2(_loc5_.y, _loc5_.x);
        ray.rayLength = _loc5_.length;
        ray.rayRotation = _loc4_;
        end.world.damageActor(end, param3);
        _loc6_++;
      }
    }
  }

  updateTargets(param1: Point, param2: Point, param3: number): void {
    let _loc7_ = NaN;
    let _loc8_: number[];
    let _loc9_ = NaN;
    let _loc10_ = 0;
    let _loc11_ = NaN;
    this.getTargetsList();
    let _loc4_ = this._gunReach;
    const _loc5_ = this.getCloserTargetFacingGun(param1, param2);
    if (_loc5_ != -1) {
      this._usedRays = 0;
      if (this._rays[0] != null && this._rays[0].endTargetActor != this._targets[_loc5_]) {
        this.resetAllRays();
      }
      _loc7_ = this.connectWithRay(
        this._owner,
        this._targets[_loc5_],
        param1,
        this._targets[_loc5_].centerOffset,
        0,
        0,
        param3,
      );
      _loc4_ -= _loc7_;
      this._targetHitByRay[_loc5_] = true;
      _loc8_ = [];
      _loc9_ = this.getCloserTarget(_loc5_, _loc4_);
      while (_loc9_ != -1 && this._usedRays < TazerTargetFinder.MAX_RAYS && _loc4_ > 0) {
        _loc8_.push(_loc9_);
        _loc7_ = this.connectWithRay(
          this._targets[_loc5_],
          this._targets[_loc9_],
          this._targets[_loc5_].centerOffset,
          this._targets[_loc9_].centerOffset,
          0.2,
          0.1,
          param3,
        );
        _loc4_ -= _loc7_;
        this._targetHitByRay[_loc9_] = true;
        _loc9_ = this.getCloserTarget(_loc5_, _loc4_);
      }
      _loc10_ = 0;
      while (_loc10_ < _loc8_.length) {
        if (this._usedRays >= TazerTargetFinder.MAX_RAYS - 1 || _loc4_ <= 0) {
          break;
        }
        _loc11_ = this.getCloserTarget(_loc8_[_loc10_], _loc4_);
        while (_loc11_ != -1 && this._usedRays < TazerTargetFinder.MAX_RAYS && _loc4_ > 0) {
          _loc7_ = this.connectWithRay(
            this._targets[_loc8_[_loc10_]],
            this._targets[_loc11_],
            this._targets[_loc8_[_loc10_]].centerOffset,
            this._targets[_loc11_].centerOffset,
            0.4,
            0.1,
            param3,
          );
          _loc4_ -= _loc7_;
          this._targetHitByRay[_loc11_] = true;
          _loc11_ = this.getCloserTarget(_loc8_[_loc10_], _loc4_);
        }
        _loc10_++;
      }
    } else {
      if (!(this._usedRays == 1 && this._rays[0]!.endTargetActor == null)) {
        this.resetAllRays();
        this.fireOneRay(param1, param2, param3);
      }
      this._usedRays = 1;
    }
    let _loc6_ = this._usedRays;
    while (_loc6_ < TazerTargetFinder.MAX_RAYS) {
      this.removeRayActor(_loc6_);
      _loc6_++;
    }
  }

  private removeRayActor(param1: number): void {
    const ray = this._rays[param1];
    if (ray) {
      ray.startTargetActor = null;
      ray.endTargetActor = null;
      this._owner.world.removeActor(ray);
      this._rays[param1] = null;
    }
  }

  resetAllRays(): void {
    let _loc1_ = 0;
    while (_loc1_ < TazerTargetFinder.MAX_RAYS) {
      this.removeRayActor(_loc1_);
      _loc1_++;
    }
    this._usedRays = 0;
  }

  private fireOneRay(param1: Point, param2: Point, param3: number): void {
    this.removeRayActor(0);
    const ray = new TazerRay(this._owner.world);
    this._rays[0] = ray;
    ray.showLightningBallAtOrigin = true;
    ray.startTargetActor = this._owner;
    ray.endTargetActor = null;
    const _loc4_ = Math.atan2(param2.y, param2.x);
    ray.rayRotation = _loc4_;
    ray.rayLength = this._gunReach;
    ray.startTargetOffset = param1;
    ray.animateConnectionDelaySeconds = 0;
    ray.animateConnectionLengthSeconds = 0;
    ray.gunLevel = param3;
    this._owner.world.addActor(ray);
    this._usedRays = 1;
  }

  private connectWithRay(
    param1: Actor,
    param2: Actor,
    param3: Point,
    param4: Point,
    param5: number,
    param6 = 0.3,
    param7 = 1,
  ): number {
    let _loc9_: Point;
    let _loc10_ = NaN;
    const _loc8_ = this._usedRays;
    let ray = this._rays[_loc8_];
    if (ray == null || ray.startTargetActor != param1 || ray.endTargetActor != param2) {
      this.removeRayActor(_loc8_);
      ray = new TazerRay(this._owner.world);
      this._rays[_loc8_] = ray;
      ray.startTargetActor = param1;
      ray.endTargetActor = param2;
      _loc9_ = new Point(
        param2.position.x + param4.x - (param1.position.x + param3.x),
        param2.position.y + param4.y - (param1.position.y + param3.y),
      );
      _loc10_ = Math.atan2(_loc9_.y, _loc9_.x);
      ray.rayRotation = _loc10_;
      ray.rayLength = _loc9_.length;
      ray.startTargetOffset = param3.clone();
      ray.gunLevel = param7;
      ray.animateConnectionDelaySeconds = param5;
      ray.animateConnectionLengthSeconds = param6;
      if (param1 == this._owner) {
        ray.showLightningBallAtOrigin = true;
      }
      this._owner.world.addActor(ray);
    }
    ++this._usedRays;
    return ray.rayLength;
  }

  private getCloserTarget(param1: number, param2: number): number {
    let _loc7_: Point;
    let _loc3_ = -1;
    let _loc4_ = this._gunReach;
    const _loc5_ = this._targets[param1];
    let _loc6_ = 0;
    while (_loc6_ < this._targets.length) {
      if (_loc6_ != param1 && this._targetHitByRay[_loc6_] == false) {
        const t = this._targets[_loc6_];
        _loc7_ = new Point(
          t.position.x + t.centerOffset.x - (_loc5_.position.x + _loc5_.centerOffset.x),
          t.position.y + t.centerOffset.y - (_loc5_.position.y + _loc5_.centerOffset.y),
        );
        if (_loc7_.length <= param2) {
          if (_loc7_.length <= _loc4_) {
            _loc4_ = _loc7_.length;
            _loc3_ = _loc6_;
          }
        }
      }
      _loc6_++;
    }
    return _loc3_;
  }

  private getCloserTargetFacingGun(param1: Point, param2: Point): number {
    let _loc6_ = NaN;
    let _loc7_: Point;
    let _loc8_ = NaN;
    let _loc9_ = NaN;
    let _loc3_ = -1;
    let _loc4_ = this._gunReach;
    let _loc5_ = 0;
    while (_loc5_ < this._targets.length) {
      const t = this._targets[_loc5_];
      _loc6_ = Math.atan2(param2.y, param2.x);
      _loc7_ = new Point(
        t.position.x + t.centerOffset.x - (this._owner.position.x + param1.x),
        t.position.y + t.centerOffset.y - (this._owner.position.y + param1.y),
      );
      _loc8_ = Math.atan2(_loc7_.y, _loc7_.x);
      _loc9_ = this.radAngleDifferenceAbs(_loc6_, _loc8_);
      if ((_loc9_ < 0.3 && _loc7_.length <= this._gunReach) || _loc7_.length <= this._tooCloseToMiss) {
        if (_loc7_.length <= _loc4_) {
          _loc4_ = _loc7_.length;
          _loc3_ = _loc5_;
        }
      }
      _loc5_++;
    }
    return _loc3_;
  }

  private radAngleDifferenceAbs(param1: number, param2: number): number {
    const _loc3_ = Math.abs(param1 - param2);
    return Math.min(2 * Math.PI - _loc3_, _loc3_);
  }

  get gunReach(): number {
    return this._gunReach;
  }

  set gunReach(param1: number) {
    this._gunReach = param1;
  }

  get rays(): (TazerRay | null)[] {
    return this._rays;
  }
}
