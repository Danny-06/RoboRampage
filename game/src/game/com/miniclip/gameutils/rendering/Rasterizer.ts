// com.miniclip.gameutils.rendering.Rasterizer
import { Bitmap } from '../../../../../flash/display/Bitmap';
import { BitmapData } from '../../../../../flash/display/BitmapData';
import { PixelSnapping } from '../../../../../flash/display/constants';
import type { DisplayObject } from '../../../../../flash/display/DisplayObject';
import { Matrix } from '../../../../../flash/geom/Matrix';
import { Point } from '../../../../../flash/geom/Point';
import { Rectangle } from '../../../../../flash/geom/Rectangle';

export class Rasterizer {
  rasterize(param1: DisplayObject, param2: Bitmap | null = null, param3 = false, param4 = 0): Bitmap {
    if (!param2) {
      param2 = new Bitmap(null, PixelSnapping.ALWAYS, false);
    }
    if (!param1.parent) {
      throw new Error(
        'The specified DisplayObject needs to be contained in a DisplayObjectContainer before calling this method.',
      );
    }
    const _loc5_ = param1.getBounds(param1.parent);
    // BitmapData takes int sizes: the bounds' width and height are truncated.
    const _loc6_ = new BitmapData(_loc5_.width | 0, _loc5_.height | 0, true, 0);
    param2.bitmapData = _loc6_;
    if (param3) {
      _loc6_.fillRect(new Rectangle(0, 0, _loc6_.width, _loc6_.height), param4 >>> 0);
    }
    const _loc7_ = new Matrix();
    _loc7_.rotate((param1.rotation * Math.PI) / 180);
    const _loc8_ = param1.x - _loc5_.x;
    const _loc9_ = param1.y - _loc5_.y;
    _loc7_.translate(_loc8_, _loc9_);
    _loc6_.draw(param1, _loc7_);
    param2.x = _loc5_.x;
    param2.y = _loc5_.y;
    return param2;
  }

  blit(param1: Bitmap, param2: Bitmap, param3 = false): void {
    let _loc8_: Rectangle;
    let _loc9_: BitmapData;
    if (param1.rotation != 0 || param2.rotation != 0) {
      throw new Error('The blit method cannot be used with rotated Bitmaps.');
    }
    const _loc4_ = new Rectangle(
      Math.round(param2.x),
      Math.round(param2.y),
      Math.round(param2.width),
      Math.round(param2.height),
    );
    const _loc5_ = new Rectangle(
      Math.round(param1.x),
      Math.round(param1.y),
      Math.round(param1.width),
      Math.round(param1.height),
    );
    const _loc6_ = param1.bitmapData!;
    const _loc7_ = param2.bitmapData!;
    if (_loc4_.containsRect(_loc5_) || !param3) {
      _loc7_.copyPixels(
        _loc6_,
        _loc6_.rect,
        new Point(param1.x - param2.x, param1.y - param2.y),
        null,
        null,
        true,
      );
    } else {
      _loc8_ = _loc4_.union(_loc5_);
      _loc9_ = new BitmapData(_loc8_.width | 0, _loc8_.height | 0, true, 0);
      _loc9_.copyPixels(_loc7_, _loc7_.rect, new Point(_loc4_.x - _loc8_.x, _loc4_.y - _loc8_.y));
      _loc9_.copyPixels(
        _loc6_,
        _loc6_.rect,
        new Point(_loc5_.x - _loc8_.x, _loc5_.y - _loc8_.y),
        null,
        null,
        true,
      );
      param2.bitmapData = _loc9_;
      param2.x = _loc8_.x;
      param2.y = _loc8_.y;
    }
  }
}
