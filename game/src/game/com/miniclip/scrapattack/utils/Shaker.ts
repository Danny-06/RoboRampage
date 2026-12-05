// com.miniclip.scrapattack.utils.Shaker
import { Point } from '../../../../../flash/geom/Point';

export class Shaker {
  private _shake: Point;

  private _shakeVelocity: Point;

  private _counter = 0;

  constructor() {
    this._shake = new Point();
    this._shakeVelocity = new Point();
  }

  shake(param1: number): void {
    const _loc2_ = Math.random() * Math.PI * 2;
    this._shakeVelocity.x = Math.cos(_loc2_) * param1;
    this._shakeVelocity.y = Math.sin(_loc2_) * param1;
    this._counter = 40;
  }

  update(): void {
    if (--this._counter <= 0) {
      return;
    }
    this._shakeVelocity.x += (0 - this._shake.x) / 3;
    this._shakeVelocity.y += (0 - this._shake.y) / 3;
    this._shake.x += this._shakeVelocity.x;
    this._shake.y += this._shakeVelocity.y;
    this._shakeVelocity.x *= 0.9;
    this._shakeVelocity.y *= 0.9;
  }

  get offset(): Point {
    return this._shake;
  }
}
