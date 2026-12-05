// com.miniclip.scrapattack.particles.SmokePuffController
import type { Event } from '../../../../../flash/events/Event';
import { ParticleController } from './core/ParticleController';

export class SmokePuffController extends ParticleController {
  override update(_param1: Event | null = null): void {
    const model = this._model!;
    if (--model.life == 0) {
      this.dspObj.parent!.removeChild(this.dspObj);
      return;
    }
    model.position = model.position.add(model.velocity);
    model.alpha += model.deltaAlpha;
    model.scale += model.deltaScale;
    this._particle!.update(model);
  }
}
