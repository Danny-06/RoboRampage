// com.miniclip.scrapattack.actors.bosses.states.BazookaIdleState
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { BossState } from './BossState';

export class BazookaIdleState extends BossState {
  constructor(param1: EnemyRobot) {
    super(param1, 'BazookaIdle', 3);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.bazookaRetractingState;
  }
}
