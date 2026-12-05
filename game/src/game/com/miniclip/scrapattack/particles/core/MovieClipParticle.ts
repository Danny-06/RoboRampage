// com.miniclip.scrapattack.particles.core.MovieClipParticle
import type { DisplayObject } from '../../../../../../flash/display/DisplayObject';
import type { MovieClip } from '../../../../../../flash/display/MovieClip';
import type { IParticle } from './IParticle';
import type { ParticleModel } from './ParticleModel';

export class MovieClipParticle implements IParticle {
  private _movieClip: MovieClip;

  constructor(param1: MovieClip) {
    this._movieClip = param1;
    this._movieClip.stop();
  }

  update(param1: ParticleModel): void {
    this._movieClip.x = param1.position.x;
    this._movieClip.y = param1.position.y;
    this._movieClip.gotoAndStop(
      Math.round(((param1.startLife - param1.life) / param1.startLife) * this._movieClip.framesLoaded),
    );
    this._movieClip.alpha = param1.alpha;
    this._movieClip.scaleX = this._movieClip.scaleY = param1.scale;
  }

  getDisplayObject(): DisplayObject {
    return this._movieClip;
  }

  clone(): IParticle {
    return new MovieClipParticle(this._movieClip);
  }
}
