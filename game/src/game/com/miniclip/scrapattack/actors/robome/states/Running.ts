// com.miniclip.scrapattack.actors.robome.states.Running
import { as } from '../../../../../../../flash/as3';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import { RobotState } from '../../../fsm/RobotState';
import { ScrapAttackAudio } from '../../../sound/ScrapAttackAudio';
import { LandRobot } from '../../LandRobot';
import type { Robot } from '../../Robot';
import { RoboMeStateMachine } from '../RoboMeStateMachine';

export class Running extends RobotState {
  private _offGroundElapsed = 0;

  constructor(param1: Robot) {
    super(param1, 'running');
  }

  override update(param1: number): void {
    super.update(param1);
    if (!as(this._character, LandRobot)!.onGround) {
      this._offGroundElapsed += param1;
      if (this._offGroundElapsed > 8) {
        as(this._fsm, RoboMeStateMachine)!.changeToJumping();
      }
    } else {
      this._offGroundElapsed = 0;
    }
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this._character.world.requestSoundEffect(ScrapAttackAudio.ROBO_ME_FOOTSTEPS);
  }

  override exit(): void {
    super.exit();
    this._character.world.requestSoundEffectStop(ScrapAttackAudio.ROBO_ME_FOOTSTEPS);
  }
}
