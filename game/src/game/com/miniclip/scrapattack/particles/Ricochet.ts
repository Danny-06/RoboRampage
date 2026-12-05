// com.miniclip.scrapattack.particles.Ricochet
import { BitmapData } from '../../../../../flash/display/BitmapData';
import { Sprite } from '../../../../../flash/display/Sprite';
import { BitmapParticle } from './core/BitmapParticle';

export class Ricochet extends BitmapParticle {
  private static readonly colours: number[] = [16760576, 16773632, 5592405, 2236962];

  constructor() {
    super();
    const _loc1_ = new Sprite();
    _loc1_.graphics.beginFill(Ricochet.colours[Math.floor(Math.random() * Ricochet.colours.length)]);
    _loc1_.graphics.drawRect(0, 0, 4, 4);
    _loc1_.graphics.endFill();
    const _loc2_ = new BitmapData(_loc1_.width + 2, _loc1_.height + 2, true, 0);
    _loc2_.draw(_loc1_);
    this.bitmapData = _loc2_;
  }
}
