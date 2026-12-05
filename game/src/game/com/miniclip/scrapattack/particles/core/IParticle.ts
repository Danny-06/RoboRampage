// com.miniclip.scrapattack.particles.core.IParticle (interface)
import type { DisplayObject } from '../../../../../../flash/display/DisplayObject';
import type { ParticleModel } from './ParticleModel';

export interface IParticle {
  update(param1: ParticleModel): void;

  getDisplayObject(): DisplayObject;

  clone(): IParticle;
}
