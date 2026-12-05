// com.miniclip.scrapattack.actors.robome.states.Jumping
//
// RoboMeStateMachine and this state import each other; both uses are inside methods, so the cycle is safe
// (scripts/import-cycles.mjs).
import { as } from '../../../../../../../flash/as3';
import { RobotState } from '../../../fsm/RobotState';
import { LandRobot } from '../../LandRobot';
import type { Robot } from '../../Robot';
import { RoboMeStateMachine } from '../RoboMeStateMachine';

export class Jumping extends RobotState {
  constructor(param1: Robot) {
    super(param1, 'jumping');
  }

  override update(param1: number): void {
    super.update(param1);
    if (this.elapsed >= 3) {
      if (as(this._character, LandRobot)!.onGround) {
        as(this._fsm, RoboMeStateMachine)!.changeToRunning();
      }
    }
  }
}
