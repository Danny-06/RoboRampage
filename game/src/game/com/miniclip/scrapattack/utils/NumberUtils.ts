// com.miniclip.scrapattack.utils.NumberUtils
import { uint } from '../../../../../flash/as3';

export class NumberUtils {
  static bin2uint(param1: string): number {
    let _loc5_: string | null = null;
    const _loc2_ = uint(param1.length);
    let _loc3_ = 0;
    let _loc4_ = 0;
    while (_loc4_ < _loc2_) {
      _loc5_ = param1.charAt(_loc2_ - 1 - _loc4_);
      if (_loc5_ != '0') {
        _loc3_ = uint(_loc3_ + Math.pow(2, _loc4_));
      }
      _loc4_++;
    }
    return _loc3_;
  }
}
