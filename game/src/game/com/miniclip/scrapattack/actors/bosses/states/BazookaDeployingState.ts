// com.miniclip.scrapattack.actors.bosses.states.BazookaDeployingState
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { BossState } from './BossState';

export class BazookaDeployingState extends BossState {
  constructor(param1: EnemyRobot) {
    super(param1, 'BazookaDeploying', 3);
    this._navTargetID = BossState.NAV_ABOVE_TARGET;
    this._navSpeed = 5 / 3;
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.bazookaAttackState;
  }
}
