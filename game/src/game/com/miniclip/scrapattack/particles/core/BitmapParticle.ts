// com.miniclip.scrapattack.particles.core.BitmapParticle
import { Bitmap } from '../../../../../../flash/display/Bitmap';
import type { BitmapData } from '../../../../../../flash/display/BitmapData';
import type { DisplayObject } from '../../../../../../flash/display/DisplayObject';
import type { IParticle } from './IParticle';
import type { ParticleModel } from './ParticleModel';

export class BitmapParticle extends Bitmap implements IParticle {
  constructor(param1: BitmapData | null = null, param2 = 'auto', param3 = false) {
    super(param1, param2, param3);
  }

  update(param1: ParticleModel): void {
    this.x = param1.position.x;
    this.y = param1.position.y;
    if (this.alpha != param1.alpha) {
      this.alpha = param1.alpha;
    }
    if (this.scaleX != param1.scale) {
      this.scaleX = this.scaleY = param1.scale;
    }
    if (this.rotation != param1.rotation) {
      this.rotation = param1.rotation;
    }
  }

  getDisplayObject(): DisplayObject {
    return this;
  }

  clone(): IParticle {
    return new BitmapParticle(this.bitmapData!.clone(), this.pixelSnapping, this.smoothing);
  }
}
