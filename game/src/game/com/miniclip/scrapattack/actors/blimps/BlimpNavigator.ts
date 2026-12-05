// com.miniclip.scrapattack.actors.blimps.BlimpNavigator
//
// `_topSpeed` is read into a local in calculateFlyVector and never used, as in the original. `_cnt` is an int
// that takes `_frequency` (a Number, 1 by default): int() keeps the original's truncation.
import { int } from '../../../../../../flash/as3';
import { Point } from '../../../../../../flash/geom/Point';
import type { Blimp } from './Blimp';

export class BlimpNavigator {
  private _blimp: Blimp;

  targetLocation: Point | null = null;

  flyVector: Point;

  private _cnt = 0;

  private _frequency = NaN;

  private _speed = NaN;

  private _topSpeed = NaN;

  constructor(param1: Blimp, param2 = 1, param3 = 0.05, param4 = 2) {
    this._blimp = param1;
    this._frequency = param2;
    this._speed = param3;
    this._topSpeed = param4;
    this.flyVector = new Point();
  }

  update(): void {
    if (this._cnt == 0) {
      this.flyVector = this.calculateFlyVector();
    }
    this._blimp.fly(this.flyVector.clone());
    --this._cnt;
    if (this._cnt < 0) {
      this._cnt = int(this._frequency);
    }
  }

  private calculateFlyVector(): Point {
    let _loc2_: Point | null = null;
    let _loc4_ = NaN;
    let _loc5_ = NaN;
    const _loc1_ = this.targetLocation!.subtract(this._blimp.position);
    if (_loc1_.length > 0.01) {
      _loc2_ = this._blimp.linearVelocity;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- read and never used, as in the original
      const _loc3_ = this._topSpeed;
      _loc1_.x -= _loc2_.x * 3;
      _loc1_.y -= _loc2_.y * 3;
      _loc4_ = this._speed;
      _loc5_ = this._speed;
      _loc1_.x *= _loc4_;
      _loc1_.y *= _loc5_;
    } else {
      _loc1_.x = _loc1_.y = 0;
    }
    return _loc1_;
  }

  get speed(): number {
    return this._speed;
  }

  set speed(param1: number) {
    this._speed = param1;
  }

  get topSpeed(): number {
    return this._topSpeed;
  }

  set topSpeed(param1: number) {
    this._topSpeed = param1;
  }
}
