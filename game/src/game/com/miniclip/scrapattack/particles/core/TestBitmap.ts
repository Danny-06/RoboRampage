// com.miniclip.scrapattack.particles.core.TestBitmap
//
// As the original, the drawn bitmap goes to the parameter, not to bitmapData: the particle shows what it was given.
import { BitmapData } from '../../../../../../flash/display/BitmapData';
import { Sprite } from '../../../../../../flash/display/Sprite';
import { BitmapParticle } from './BitmapParticle';

export class TestBitmap extends BitmapParticle {
  constructor(param1: BitmapData | null = null, param2 = 'auto', param3 = false) {
    super(param1, param2, param3);
    const _loc4_ = new Sprite();
    _loc4_.graphics.beginFill(16711680);
    _loc4_.graphics.drawRect(0, 0, 4, 4);
    _loc4_.graphics.endFill();
    const _loc5_ = new BitmapData(_loc4_.width, _loc4_.height, true, 0);
    _loc5_.draw(_loc4_);
    param1 = _loc5_;
  }
}
