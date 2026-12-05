// com.miniclip.scrapattack.actors.blimps.states.PostBombing
import { Point } from '../../../../../../../flash/geom/Point';
import { Fly } from '../../../../box2dgame/actions/Fly';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { BlimpState } from './BlimpState';

export class PostBombing extends BlimpState {
  constructor(param1: EnemyRobot) {
    super(param1, 'hatch_closing', 36);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.travellingState;
    const _loc2_ = this._owner.position.x + this._owner.orientation * 20;
    const _loc3_ = this._owner.position.y - 2;
    this._owner.performAction(new Fly(new Point(_loc2_, _loc3_), 0.25));
  }
}
