// com.miniclip.scrapattack.rendering.spritecontrollers.AnimationSpCtrl
//
// SpriteController's constructor calls setDisplayObject (sets _frames) and addToRenderer → update (counts
// _frmcnt): all three fields are set in preSuper, before it (trap 20).
import { as, preSuper } from '../../../../../../flash/as3';
import type { DisplayObject } from '../../../../../../flash/display/DisplayObject';
import type { DisplayObjectContainer } from '../../../../../../flash/display/DisplayObjectContainer';
import { MovieClip } from '../../../../../../flash/display/MovieClip';
import type { Actor } from '../../../box2dgame/actors/Actor';
import { ActorSpriteCtrl } from '../../../box2dgame/rendering/ActorSpriteCtrl';
import type { Renderer } from '../../../box2dgame/rendering/Renderer';

export class AnimationSpCtrl extends ActorSpriteCtrl {
  private _frames!: number;

  private _frmcnt!: number;

  private _finished!: boolean;

  constructor(
    param1: Renderer | null,
    param2: DisplayObjectContainer | null,
    param3: number,
    param4: Actor | null = null,
    param5: DisplayObject | null = null,
  ) {
    preSuper(new.target, (self) => {
      self._frames = 0;
      self._frmcnt = 0;
      self._finished = false;
    });
    super(param1, param2, param3, param4, param5);
  }

  override update(): void {
    super.update();
    if (this._frmcnt == this._frames && !this._finished) {
      as(this.dspObj, MovieClip)!.stop();
      this._finished = true;
    }
    ++this._frmcnt;
  }

  protected override setDisplayObject(param1: DisplayObject | null): void {
    super.setDisplayObject(param1);
    as(this.dspObj, MovieClip)!.play();
    this._frames = as(this.dspObj, MovieClip)!.totalFrames;
  }
}
