// com.miniclip.scrapattack.rendering.spritecontrollers.BazookaAimCursorSprCtrl
//
// Trap 20: SpriteController's constructor calls addToRenderer and ActorSpriteCtrl's preSuper sets `actor`, both
// overridden here; the three fields have no initialiser and are set to null in preSuper, which runs first.
// `actor` is overridden as a setter only in the original; the getter is written out to keep the base's (trap list:
// one-sided accessor overrides). The asset's `s_missile` and `s_crosshair` are named children (instance properties).
import { as, preSuper } from '../../../../../../flash/as3';
import type { DisplayObjectContainer } from '../../../../../../flash/display/DisplayObjectContainer';
import { MovieClip } from '../../../../../../flash/display/MovieClip';
import type { Sprite } from '../../../../../../flash/display/Sprite';
import type { Actor } from '../../../box2dgame/actors/Actor';
import { ActorSpriteCtrl } from '../../../box2dgame/rendering/ActorSpriteCtrl';
import type { Renderer } from '../../../box2dgame/rendering/Renderer';
import { BazookaAimCursor } from '../../gadgets/BazookaAimCursor';

export class BazookaAimCursorSprCtrl extends ActorSpriteCtrl {
  private _missileIndicator!: MovieClip | null;

  private _bazookaAimCursorActor!: BazookaAimCursor | null;

  private _crosshair!: MovieClip | null;

  constructor(
    param1: Renderer | null,
    param2: DisplayObjectContainer | null,
    param3: number,
    param4: Actor | null = null,
    param5: Sprite | null = null,
  ) {
    preSuper(new.target, (self) => {
      self._missileIndicator = null;
      self._bazookaAimCursorActor = null;
      self._crosshair = null;
    });
    super(param1, param2, param3, param4, param5);
  }

  protected override addToRenderer(): void {
    this._bazookaAimCursorActor = as(this.actor, BazookaAimCursor);
    const named = this.dspObj as unknown as Record<string, unknown>;
    this._missileIndicator = as(named['s_missile'], MovieClip);
    this._crosshair = as(named['s_crosshair'], MovieClip);
    this._crosshair!.stop();
    this.updateReloadTimePercent();
    this._missileIndicator!.visible = false;
    super.addToRenderer();
  }

  override update(): void {
    super.update();
    this.updateReloadTimePercent();
    if (this._bazookaAimCursorActor == null || this._bazookaAimCursorActor.currentRocket == null) {
      this._missileIndicator!.visible = false;
    } else {
      this._missileIndicator!.rotation = this._bazookaAimCursorActor.currentRocket.angle;
      if (this._missileIndicator!.rotation != 0) {
        this._missileIndicator!.visible = true;
      }
    }
  }

  private updateReloadTimePercent(): void {
    if (this._bazookaAimCursorActor != null) {
      this._crosshair!.gotoAndStop(this._bazookaAimCursorActor.reloadTimePercent);
    }
  }

  override get actor(): Actor | null {
    return super.actor;
  }

  override set actor(param1: Actor | null) {
    super.actor = param1;
    this._bazookaAimCursorActor = as(param1, BazookaAimCursor);
  }
}
