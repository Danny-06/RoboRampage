// com.miniclip.scrapattack.rendering.spritecontrollers.TazerRaySpCtrl
//
// Draws a TazerRay: the graphics sit where the ray starts (its start actor's position plus the offset) and take
// the ray's length and angle each update. A ray into the air is drawn at 55 % alpha. Trap 20: update runs during
// SpriteController's constructor and reads both fields, which the original sets before super(...): they are set
// in preSuper. The graphics are made before super(...), as in the original, and passed as the display object.
import { as, preSuper } from '../../../../../../flash/as3';
import type { DisplayObject } from '../../../../../../flash/display/DisplayObject';
import type { DisplayObjectContainer } from '../../../../../../flash/display/DisplayObjectContainer';
import type { Actor } from '../../../box2dgame/actors/Actor';
import { ActorSpriteCtrl } from '../../../box2dgame/rendering/ActorSpriteCtrl';
import type { Renderer } from '../../../box2dgame/rendering/Renderer';
import { TazerRay } from '../../gadgets/TazerRay';
import { TazerRayMasked } from './TazerRayMasked';

export class TazerRaySpCtrl extends ActorSpriteCtrl {
  private _tazerRayActor!: TazerRay | null;

  private _tazerRayGraphics!: TazerRayMasked;

  constructor(
    param1: Renderer | null,
    param2: DisplayObjectContainer | null,
    param3: number,
    param4: Actor | null = null,
    _param5: DisplayObject | null = null,
  ) {
    const ray = as(param4, TazerRay);
    const _loc6_ = ray!.endTargetActor != null;
    const graphics = new TazerRayMasked(ray!.gunLevel, ray!.showLightningBallAtOrigin, _loc6_);
    preSuper(new.target, (self) => {
      self._tazerRayActor = ray;
      self._tazerRayGraphics = graphics;
    });
    super(param1, param2, param3, param4, graphics);
    if (!(
      ray!.showLightningBallAtOrigin ||
      (ray!.animateConnectionLengthSeconds == 0 && ray!.animateConnectionDelaySeconds == 0)
    )) {
      this._tazerRayGraphics.animateConnection(
        ray!.animateConnectionDelaySeconds,
        ray!.animateConnectionLengthSeconds,
      );
    }
    if (ray!.endTargetActor == null) {
      this._tazerRayGraphics.alpha = 0.55;
    }
  }

  override update(): void {
    const ray = this._tazerRayActor;
    if (Boolean(ray) && Boolean(ray!.startTargetActor)) {
      const start = ray!.startTargetActor!;
      this.dspObj!.x = (start.position.x + ray!.startTargetOffset.x + ray!.centerOffset.x) * this._scale;
      this.dspObj!.y = (start.position.y + ray!.startTargetOffset.y + ray!.centerOffset.y) * this._scale;
      this._tazerRayGraphics.rayLength = ray!.rayLength * this._scale;
      this._tazerRayGraphics.rayRotation = ray!.rayRotation;
      this._tazerRayGraphics.updateLightningBall();
    }
  }
}
