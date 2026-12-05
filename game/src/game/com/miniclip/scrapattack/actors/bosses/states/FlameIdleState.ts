// com.miniclip.scrapattack.actors.bosses.states.FlameIdleState
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { BossState } from './BossState';

export class FlameIdleState extends BossState {
  constructor(param1: EnemyRobot) {
    super(param1, 'FlameIdle', 3);
    this._navSpeed = 5 / 3;
  }

  override enter(param1: FiniteStateMachine): void {
    this._navTargetID = BossState.NAV_ABOVE_TARGET;
    super.enter(param1);
    this.nextState = this.fsm.flameAttackState;
  }
}
