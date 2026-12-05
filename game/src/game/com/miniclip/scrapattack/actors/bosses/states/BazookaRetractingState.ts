// com.miniclip.scrapattack.actors.bosses.states.BazookaRetractingState
//
// The original sets _navTargetID and _navSpeed before super(...): they are set in preSuper, and BossState's
// start values (prototype defaults) do not undo them.
import { preSuper } from '../../../../../../../flash/as3';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { BossState } from './BossState';

export class BazookaRetractingState extends BossState {
  constructor(param1: EnemyRobot) {
    preSuper(new.target, (self) => {
      self._navTargetID = BossState.NAV_ABOVE_TARGET;
      self._navSpeed = 5;
    });
    super(param1, 'BazookaRetracting', 2);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.normalState;
  }
}
