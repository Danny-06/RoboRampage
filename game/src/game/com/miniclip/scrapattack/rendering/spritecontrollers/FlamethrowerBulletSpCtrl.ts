// com.miniclip.scrapattack.rendering.spritecontrollers.FlamethrowerBulletSpCtrl
import type { DisplayObjectContainer } from '../../../../../../flash/display/DisplayObjectContainer';
import { BlendMode } from '../../../../../../flash/display/constants';
import type { Sprite } from '../../../../../../flash/display/Sprite';
import type { Actor } from '../../../box2dgame/actors/Actor';
import type { Renderer } from '../../../box2dgame/rendering/Renderer';
import { ProjectileSpCtrl } from './ProjectileSpCtrl';

export class FlamethrowerBulletSpCtrl extends ProjectileSpCtrl {
  constructor(
    param1: Renderer | null,
    param2: DisplayObjectContainer | null,
    param3: number,
    param4: Actor | null = null,
    param5: Sprite | null = null,
  ) {
    super(param1, param2, param3, param4, param5);
    this.dspObj!.blendMode = BlendMode.ADD;
  }

  override update(): void {
    super.update();
  }
}
