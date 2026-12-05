// com.miniclip.scrapattack.actors.bosses.states.SawStoppedState
import type { Point } from '../../../../../../../flash/geom/Point';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { BossState } from './BossState';

export class SawStoppedState extends BossState {
  private _fixedNavTarget: Point | null = null;

  constructor(param1: EnemyRobot) {
    super(param1, 'SawIdle', 0.2);
    this._navSpeed = 8;
    this._navTargetID = BossState.NAV_HOVER_TARGET;
    this._navElevation = -15;
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.sawAttackState;
    this._fixedNavTarget = this.getNavigationTarget(this._navTargetID);
  }

  protected override navigate(param1: number): void {
    this.fly(this._fixedNavTarget!, this._navSpeed, param1);
  }
}
