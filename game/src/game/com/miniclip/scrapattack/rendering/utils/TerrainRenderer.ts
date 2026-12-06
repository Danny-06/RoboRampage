// com.miniclip.scrapattack.rendering.utils.TerrainRenderer
import { int, uint } from '../../../../../../flash/as3';
import { CapsStyle, JointStyle, LineScaleMode } from '../../../../../../flash/display/constants';
import type { Sprite } from '../../../../../../flash/display/Sprite';
import { Point } from '../../../../../../flash/geom/Point';
import { PolygonRenderer } from '../../../gameutils/rendering/PolygonRenderer';

export class TerrainRenderer extends PolygonRenderer {
  private _rand: number[];

  constructor(param1: Sprite, param2 = 1) {
    super(param1, param2);
    this._rand = new Array<number>(100).fill(0);
    let _loc3_ = 0;
    while (_loc3_ < this._rand.length) {
      this._rand[_loc3_] = Math.random() * 2 - 1;
      _loc3_++;
    }
  }

  override draw(param1: Point[]): void {
    let _loc2_: Point | null = null;
    let _loc3_: Point | null = null;
    let _loc5_ = 0;
    this._sprite.graphics.clear();
    if (param1.length < 1) {
      return;
    }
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
    if (this.bitmapFill) {
      this._sprite.graphics.beginBitmapFill(this.bitmapFill, null, true, false);
    } else {
      this._sprite.graphics.beginFill(this.fillColor, this.fillAlpha);
    }
    const _loc4_ = uint(param1.length);
    _loc2_ = param1[0];
    this._sprite.graphics.moveTo(_loc2_.x * this._scale, _loc2_.y * this._scale);
    _loc5_ = 1;
    while (_loc5_ < _loc4_) {
      _loc3_ = param1[_loc5_];
      this.drawSegment(_loc2_, _loc3_, _loc5_);
      _loc2_ = _loc3_;
      _loc5_++;
    }
    this._sprite.graphics.endFill();
  }

  private drawSegment(param1: Point, param2: Point, param3: number): void {
    param3 = int(param3);
    let _loc14_ = NaN;
    let _loc15_ = NaN;
    let _loc16_ = NaN;
    let _loc4_ = param1.x;
    let _loc5_ = param1.y;
    const _loc6_ = new Point(param2.x - param1.x, param2.y - param1.y);
    const _loc7_ = Math.abs(_loc6_.y);
    // Unused in the original.
    void (_loc7_ / 2);
    const _loc9_ = int(Math.floor(_loc7_) + 1);
    const _loc10_ = new Point(_loc6_.x / (_loc9_ + 1), _loc6_.y / (_loc9_ + 1));
    const _loc11_ = _loc7_ == 0 ? 0.1 : _loc7_ / (_loc9_ + 1);
    const _loc12_ = this._rand;
    let _loc13_ = 0;
    while (_loc13_ < _loc9_) {
      _loc4_ += _loc10_.x;
      _loc5_ += _loc10_.y;
      _loc14_ = _loc12_[param3 % 100];
      _loc15_ = _loc14_ * _loc11_;
      _loc16_ = _loc5_ + _loc15_;
      this._sprite.graphics.lineTo(_loc4_ * this._scale, _loc16_ * this._scale);
      param3++;
      _loc13_++;
    }
    this._sprite.graphics.lineTo(param2.x * this._scale, param2.y * this._scale);
  }
}
