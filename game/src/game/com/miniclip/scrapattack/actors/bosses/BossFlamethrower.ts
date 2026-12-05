// com.miniclip.scrapattack.actors.bosses.BossFlamethrower
import type { MovieClip } from '../../../../../../flash/display/MovieClip';
import type { CharacterActor } from '../../../box2dgame/actors/CharacterActor';
import { Gun } from '../../gadgets/Gun';

export class BossFlamethrower extends Gun {
  constructor(param1: CharacterActor, param2: MovieClip | null = null) {
    super(param1, param2);
    this._sound = '';
  }
}
