// com.miniclip.scrapattack.rendering.spritecontrollers.DebrisSpriteCtrl
import type { Bitmap } from '../../../../../../flash/display/Bitmap';
import type { DisplayObjectContainer } from '../../../../../../flash/display/DisplayObjectContainer';
import type { Sprite } from '../../../../../../flash/display/Sprite';
import type { Actor } from '../../../box2dgame/actors/Actor';
import { ActorSpriteCtrl } from '../../../box2dgame/rendering/ActorSpriteCtrl';
import type { Renderer } from '../../../box2dgame/rendering/Renderer';
import { Rasterizer } from '../../../gameutils/rendering/Rasterizer';

export class DebrisSpriteCtrl extends ActorSpriteCtrl {
  constructor(
    param1: Renderer | null,
    param2: DisplayObjectContainer | null,
    param3: number,
    param4: Actor | null = null,
    param5: Sprite | null = null,
  ) {
    super(param1, param2, param3, param4, param5);
  }

  getBitmap(): Bitmap {
    const _loc1_ = new Rasterizer();
    return _loc1_.rasterize(this.dspObj!, null, false, 0);
  }
}
