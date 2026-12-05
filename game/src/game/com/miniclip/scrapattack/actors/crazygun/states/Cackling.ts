// com.miniclip.scrapattack.actors.crazygun.states.Cackling
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import { ScrapAttackAudio } from '../../../sound/ScrapAttackAudio';
import type { EnemyRobot } from '../../EnemyRobot';
import { CrazyGunState } from './CrazyGunState';

export class Cackling extends CrazyGunState {
  constructor(param1: EnemyRobot) {
    super(param1, 'cackling', 60);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.followingState;
    this._character.world.requestSoundEffect(ScrapAttackAudio.CRAZY_GUN_CACKLE);
  }

  protected override applyTargetRules(): void {
    if (
      this._distanceToTarget < this._owner.crazyGunConfig.retreatDistance ||
      this._owner.canRetreat() == false
    ) {
      this._fsm!.changeState(this.fsm.followingState);
    }
  }
}
