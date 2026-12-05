// com.miniclip.scrapattack.actors.crazygun.states.Cocking
// `_orientation` is declared and never used, as in the original.
import { StopShooting } from '../../../../box2dgame/actions/StopShooting';
import { Walk } from '../../../../box2dgame/actions/Walk';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { CrazyGunState } from './CrazyGunState';

export class Cocking extends CrazyGunState {
  private _orientation = 0;

  constructor(param1: EnemyRobot) {
    super(param1, 'cocking', 72);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.attackingState;
    this._character.performAction(new StopShooting());
    this._character.performAction(new Walk(0));
  }

  override update(param1: number): void {
    super.update(param1);
  }
}
