// com.miniclip.scrapattack.particles.core.ParticleController
//
// update is overridden (SparkController, SmokePuffController) and also called directly, so it stays a method and
// the enterFrame listener is an arrow field that calls it (docs/port-conventions.md, "Functions and casts").
import type { DisplayObject } from '../../../../../../flash/display/DisplayObject';
import { Event } from '../../../../../../flash/events/Event';
import type { IParticle } from './IParticle';
import type { ParticleModel } from './ParticleModel';

export class ParticleController {
  protected _particle: IParticle | null = null;

  protected _model: ParticleModel | null = null;

  private onEnterFrame = (param1: Event): void => this.update(param1);

  setModel(param1: ParticleModel): void {
    this._model = param1;
  }

  setDisplayObject(param1: IParticle): void {
    this._particle = param1;
    this.dspObj.addEventListener(Event.ENTER_FRAME, this.onEnterFrame);
    this.dspObj.addEventListener(Event.REMOVED_FROM_STAGE, this.handleRemovedFromStage);
    this.dspObj.addEventListener(Event.ADDED_TO_STAGE, this.handleAddedToStage);
    this._model!.life = this._model!.startLife;
    this.update();
  }

  handleRemovedFromStage = (_param1: Event): void => {
    this.dspObj.removeEventListener(Event.ENTER_FRAME, this.onEnterFrame);
  };

  handleAddedToStage = (_param1: Event): void => {
    this.dspObj.addEventListener(Event.ENTER_FRAME, this.onEnterFrame);
  };

  update(_param1: Event | null = null): void {
    const model = this._model!;
    if (--model.life == 0) {
      this.dspObj.parent!.removeChild(this.dspObj);
      return;
    }
    model.velocity = model.velocity.add(model.gravity);
    model.velocity.x *= model.damping.x;
    model.velocity.y *= model.damping.y;
    model.position = model.position.add(model.velocity);
    model.alpha += model.deltaAlpha;
    model.scale += model.deltaScale;
    model.rotation += model.deltaRotation;
    this._particle!.update(model);
  }

  protected get dspObj(): DisplayObject {
    return this._particle!.getDisplayObject();
  }
}
