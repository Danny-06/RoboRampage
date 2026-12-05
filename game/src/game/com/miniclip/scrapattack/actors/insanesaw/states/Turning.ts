// com.miniclip.scrapattack.actors.insanesaw.states.Turning
import { int } from '../../../../../../../flash/as3';
import { Turn } from '../../../../box2dgame/actions/Turn';
import { Walk } from '../../../../box2dgame/actions/Walk';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import { Shield } from '../../../actions/Shield';
import type { EnemyRobot } from '../../EnemyRobot';
import { SpinSaw } from '../actions/SpinSaw';
import { InsaneSawState } from './InsaneSawState';

export class Turning extends InsaneSawState {
  private _orientation = 0;

  constructor(param1: EnemyRobot, param2: number) {
    super(param1, 'turning', 96);
    this._orientation = int(param2);
  }

  override enter(param1: FiniteStateMachine): void {
    this._character.performAction(new Shield(false));
    this._character.performAction(new SpinSaw(false));
    super.enter(param1);
    this.nextState = this.fsm.followingState;
    this._character.performAction(new Turn(this._orientation));
    this._character.performAction(new Walk(0));
  }

  get orientation(): number {
    return this._orientation;
  }

  set orientation(param1: number) {
    this._orientation = int(param1);
  }
}
