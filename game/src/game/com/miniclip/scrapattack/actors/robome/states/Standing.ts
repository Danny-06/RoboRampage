// com.miniclip.scrapattack.actors.robome.states.Standing
//
// Its pose is "running", and _offGroundElapsed is never read, as in the original.
import { RobotState } from '../../../fsm/RobotState';
import type { Robot } from '../../Robot';

export class Standing extends RobotState {
  private _offGroundElapsed = 0;

  constructor(param1: Robot) {
    super(param1, 'running');
  }

  override update(_param1: number): void {}
}
