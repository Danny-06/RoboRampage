// com.miniclip.scrapattack.actors.bosses.states.FlameDeployingState
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { BossState } from './BossState';

export class FlameDeployingState extends BossState {
  constructor(param1: EnemyRobot) {
    super(param1, 'FlameDeploying', 2);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.flameAttackState;
  }
}
