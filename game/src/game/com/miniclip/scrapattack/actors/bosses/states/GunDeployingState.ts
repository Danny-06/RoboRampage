// com.miniclip.scrapattack.actors.bosses.states.GunDeployingState
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { BossState } from './BossState';

export class GunDeployingState extends BossState {
  constructor(param1: EnemyRobot) {
    super(param1, 'GunDeploying', 2);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.gunAttackState;
  }
}
