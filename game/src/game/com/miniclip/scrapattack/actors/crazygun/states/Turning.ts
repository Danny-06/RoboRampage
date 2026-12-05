// com.miniclip.scrapattack.actors.crazygun.states.Turning
import { int } from '../../../../../../../flash/as3';
import { Point } from '../../../../../../../flash/geom/Point';
import { StopShooting } from '../../../../box2dgame/actions/StopShooting';
import { Turn } from '../../../../box2dgame/actions/Turn';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import { Aim } from '../../../actions/Aim';
import type { EnemyRobot } from '../../EnemyRobot';
import { CrazyGunState } from './CrazyGunState';

export class Turning extends CrazyGunState {
  private _orientation = 0;

  constructor(param1: EnemyRobot, param2: number) {
    super(param1, 'turning', 39);
    this._orientation = int(param2);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.followingState;
    this._character.performAction(new StopShooting());
    this._character.performAction(new Turn(this._orientation));
    this._character.performAction(
      new Aim(this._character.position.add(new Point(10 * this._owner.orientation, -0.5))),
    );
  }

  get orientation(): number {
    return this._orientation;
  }

  set orientation(param1: number) {
    this._orientation = int(param1);
  }
}
