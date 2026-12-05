// com.miniclip.scrapattack.actors.blimps.states.PreBombing
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { BlimpState } from './BlimpState';

export class PreBombing extends BlimpState {
  constructor(param1: EnemyRobot) {
    super(param1, 'hatch_opening', 36);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.bombingState;
  }
}
