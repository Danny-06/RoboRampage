// com.miniclip.gameutils.rendering.PolygonRenderer
import { uint } from '../../../../../flash/as3';
import type { BitmapData } from '../../../../../flash/display/BitmapData';
import { CapsStyle, JointStyle, LineScaleMode } from '../../../../../flash/display/constants';
import type { Sprite } from '../../../../../flash/display/Sprite';
import type { Point } from '../../../../../flash/geom/Point';

export class PolygonRenderer {
  lineColor = 16777215;

  lineThickness = 1;

  fillColor = 6710886;

  fillAlpha = 1;

  bitmapFill: BitmapData | null = null;

  protected _sprite: Sprite;

  protected _scale: number = NaN;

  constructor(param1: Sprite, param2 = 1) {
    this._sprite = param1;
    this._scale = param2;
  }

  draw(param1: Point[]): void {
    let _loc2_: Point;
    this._sprite.graphics.clear();
    this._sprite.graphics.lineStyle(
      this.lineThickness,
      this.lineColor,
      1,
      false,
      LineScaleMode.NORMAL,
      CapsStyle.ROUND,
      JointStyle.ROUND,
      3,
    );
    if (param1.length < 1) {
      return;
    }
    if (this.bitmapFill) {
      this._sprite.graphics.beginBitmapFill(this.bitmapFill, null, true, false);
    } else {
      this._sprite.graphics.beginFill(this.fillColor, this.fillAlpha);
    }
    const _loc3_ = uint(param1.length);
    let _loc4_ = 0;
    while (_loc4_ < _loc3_) {
      _loc2_ = param1[_loc4_];
      if (_loc4_ == 0) {
        this._sprite.graphics.moveTo(_loc2_.x * this._scale, _loc2_.y * this._scale);
      } else {
        this._sprite.graphics.lineTo(_loc2_.x * this._scale, _loc2_.y * this._scale);
      }
      _loc4_++;
    }
    this._sprite.graphics.endFill();
  }
}
