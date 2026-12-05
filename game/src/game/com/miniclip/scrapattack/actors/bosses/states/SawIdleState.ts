// com.miniclip.scrapattack.actors.bosses.states.SawIdleState
//
// enter keeps the deployed fixture in a local it never reads, as in the original.
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { BossWeapons } from '../BossWeapons';
import { BossState } from './BossState';

export class SawIdleState extends BossState {
  constructor(param1: EnemyRobot) {
    super(param1, 'SawIdle', 3);
    this._navSpeed = 5 / 3;
    this._navTargetID = BossState.NAV_HOVER_TARGET;
    this._navElevation = -15;
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.sawStoppedState;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- kept and never read, as in the original
    const _loc2_ = this._owner.deployWeapon(BossWeapons.SAW);
  }
}
