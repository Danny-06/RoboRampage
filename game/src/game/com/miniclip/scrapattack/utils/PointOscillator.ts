// com.miniclip.scrapattack.utils.PointOscillator
//
// `_turnedOn` is declared and never used, as in the original. `_iterator` is an int that counts up by one per
// step.
import { int } from '../../../../../flash/as3';
import type { Point } from '../../../../../flash/geom/Point';
import type { Oscillation } from './Oscillation';

export class PointOscillator {
  private _p0: Point;

  private _p1: Point;

  private _pnt: Point;

  private _turnedOn = false;

  private _oscillation: Oscillation;

  private _iterator = 0;

  constructor(param1: Point, param2: Point, param3: Oscillation) {
    this._p0 = param1;
    this._p1 = param2;
    this._oscillation = param3;
    this._pnt = this._p0.clone();
  }

  step(): void {
    const _loc1_ = this._oscillation.getValue(this._iterator);
    this._pnt.x = (this._p1.x - this._p0.x) * _loc1_ + this._p0.x;
    this._pnt.y = (this._p1.y - this._p0.y) * _loc1_ + this._p0.y;
    this._iterator = int(this._iterator + 1);
  }

  get currentPnt(): Point {
    return this._pnt;
  }

  get p0(): Point {
    return this._p0;
  }

  set p0(param1: Point) {
    this._p0 = param1;
  }

  get p1(): Point {
    return this._p1;
  }

  set p1(param1: Point) {
    this._p1 = param1;
  }
}
