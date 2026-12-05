// com.miniclip.box2dgame.rendering.CharacterSpriteCtrl
import type { DisplayObjectContainer } from '../../../../../flash/display/DisplayObjectContainer';
import type { Actor } from '../actors/Actor';
import { ActorSpriteCtrl } from './ActorSpriteCtrl';
import type { Renderer } from './Renderer';

export class CharacterSpriteCtrl extends ActorSpriteCtrl {
  constructor(
    param1: Renderer | null,
    param2: DisplayObjectContainer | null,
    param3: number,
    param4: Actor | null = null,
    _param5: unknown = null,
  ) {
    super(param1, param2, param3, param4);
  }
}
