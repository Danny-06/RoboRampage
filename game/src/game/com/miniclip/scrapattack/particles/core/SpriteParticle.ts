// com.miniclip.scrapattack.particles.core.SpriteParticle
import type { DisplayObject } from '../../../../../../flash/display/DisplayObject';
import { Sprite } from '../../../../../../flash/display/Sprite';
import type { IParticle } from './IParticle';
import type { ParticleModel } from './ParticleModel';

export class SpriteParticle extends Sprite implements IParticle {
  update(param1: ParticleModel): void {
    this.x = param1.position.x;
    this.y = param1.position.y;
    this.alpha = param1.alpha;
    this.scaleX = this.scaleY = param1.scale;
    this.rotation = param1.rotation;
  }

  getDisplayObject(): DisplayObject {
    return this;
  }

  clone(): IParticle {
    return new SpriteParticle();
  }
}
