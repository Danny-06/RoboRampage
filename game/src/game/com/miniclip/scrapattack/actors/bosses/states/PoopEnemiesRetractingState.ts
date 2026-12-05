// com.miniclip.scrapattack.actors.bosses.states.PoopEnemiesRetractingState
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { BossState } from './BossState';

export class PoopEnemiesRetractingState extends BossState {
  constructor(param1: EnemyRobot) {
    super(param1, 'PoopEnemiesRetracting', 2);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.normalState;
  }
}
