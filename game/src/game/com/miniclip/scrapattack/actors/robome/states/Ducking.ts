// com.miniclip.scrapattack.actors.robome.states.Ducking
import { Point } from '../../../../../../../flash/geom/Point';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import { RobotState } from '../../../fsm/RobotState';
import type { Robot } from '../../Robot';

export class Ducking extends RobotState {
  constructor(param1: Robot) {
    super(param1, 'ducking', -1);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this._character.setPosition(new Point(this._character.position.x, this._character.position.y + 1.6));
  }

  override exit(): void {
    this._character.setPosition(new Point(this._character.position.x, this._character.position.y - 0.4));
  }

  override update(_param1: number): void {}
}
