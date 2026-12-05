// com.miniclip.scrapattack.rendering.spritecontrollers.Tinter
import { uint } from '../../../../../../flash/as3';
import type { DisplayObject } from '../../../../../../flash/display/DisplayObject';
import { ColorTransform } from '../../../../../../flash/geom/ColorTransform';

export class Tinter {
  private _running = false;

  private _duration = 0;

  private _elapsed = 0;

  private _colorTransform: ColorTransform;

  private _targets: DisplayObject[];

  private _targetCount = 0;

  constructor(param1: ColorTransform, param2: number, param3: DisplayObject[]) {
    this._duration = uint(param2);
    this._colorTransform = param1;
    this._targets = param3;
  }

  start(): void {
    this._elapsed = 0;
    this._running = true;
    this._targetCount = uint(this._targets.length);
  }

  update(): void {
    let _loc1_ = 0;
    let _loc2_: ColorTransform;
    if (!this._running) {
      return;
    }
    if (this._elapsed > this._duration) {
      _loc2_ = new ColorTransform();
      this._running = false;
    } else {
      _loc2_ = this._colorTransform;
    }
    _loc1_ = 0;
    while (_loc1_ < this._targetCount) {
      this._targets[_loc1_].transform.colorTransform = _loc2_;
      _loc1_++;
    }
    ++this._elapsed;
  }
}
