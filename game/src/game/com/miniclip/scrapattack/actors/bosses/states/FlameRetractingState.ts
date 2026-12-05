// com.miniclip.scrapattack.actors.bosses.states.FlameRetractingState
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { BossState } from './BossState';

export class FlameRetractingState extends BossState {
  constructor(param1: EnemyRobot) {
    super(param1, 'FlameRetracting', 2);
  }

  override enter(param1: FiniteStateMachine): void {
    this._navTargetID = BossState.NAV_ABOVE_TARGET;
    super.enter(param1);
    this.nextState = this.fsm.normalState;
  }
}
