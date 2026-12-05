// com.miniclip.scrapattack.actors.bosses.states.GunIdleState
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { BossState } from './BossState';

export class GunIdleState extends BossState {
  constructor(param1: EnemyRobot) {
    super(param1, 'GunIdle', 3);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.gunAttackState;
  }
}
