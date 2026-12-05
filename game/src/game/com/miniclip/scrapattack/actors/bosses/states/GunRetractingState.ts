// com.miniclip.scrapattack.actors.bosses.states.GunRetractingState
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { BossState } from './BossState';

export class GunRetractingState extends BossState {
  constructor(param1: EnemyRobot) {
    super(param1, 'GunRetracting', 2);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.normalState;
  }
}
