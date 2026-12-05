// com.miniclip.scrapattack.particles.SparkController
import type { Event } from '../../../../../flash/events/Event';
import { ParticleController } from './core/ParticleController';

export class SparkController extends ParticleController {
  override update(_param1: Event | null = null): void {
    const model = this._model!;
    if (--model.life == 0) {
      this.dspObj.parent!.removeChild(this.dspObj);
      return;
    }
    model.velocity = model.velocity.add(model.gravity);
    model.velocity.x *= model.damping.x;
    model.velocity.y *= model.damping.y;
    model.position = model.position.add(model.velocity);
    model.rotation += model.deltaRotation;
    this._particle!.update(model);
  }
}
