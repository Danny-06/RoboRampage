// com.miniclip.scrapattack.actors.blimps.states.Attack
import { Point } from '../../../../../../../flash/geom/Point';
import { Shoot } from '../../../../box2dgame/actions/Shoot';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import { Aim } from '../../../actions/Aim';
import { Shield } from '../../../actions/Shield';
import type { EnemyRobot } from '../../EnemyRobot';
import { BlimpState } from './BlimpState';

export class Attack extends BlimpState {
  constructor(param1: EnemyRobot) {
    super(param1, 'attacking', 75);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.retractingState;
    this._owner.performAction(new Shield(false));
  }

  override update(param1: number): void {
    super.update(param1);
    const _loc2_ = this._owner.target!.position.subtract(new Point(0, 2));
    const _loc3_ = this.duration - 15;
    if (this.elapsed < _loc3_) {
      this._character.performAction(new Aim(_loc2_));
      this._character.performAction(new Shoot(_loc2_));
    } else if (this.elapsed == _loc3_) {
      this._character.performAction(
        new Aim(this._character.position.add(new Point(10 * this._owner.orientation, 2))),
      );
    }
  }
}
