// com.miniclip.scrapattack.actors.bosses.BossBazooka
//
// fire() does what Gun's does, as in the original.
import type { MovieClip } from '../../../../../../flash/display/MovieClip';
import type { CharacterActor } from '../../../box2dgame/actors/CharacterActor';
import { Gun } from '../../gadgets/Gun';

export class BossBazooka extends Gun {
  constructor(param1: CharacterActor, param2: MovieClip | null = null) {
    super(param1, param2);
  }

  protected override fire(): void {
    const _loc1_ = this.getNewProjectile();
    _loc1_.setPosition(this.bulletInfo.position!);
    _loc1_.setLinearVelocity(this.bulletInfo.velocity!);
    this._owner.world.addActor(_loc1_);
    this._owner.world.requestSoundEffect(this._sound!);
  }
}
