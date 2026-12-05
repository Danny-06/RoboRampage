// com.miniclip.scrapattack.actors.robome.RoboMeStateMachine
import { FiniteStateMachine } from '../../../gameutils/statemachine/FiniteStateMachine';
import type { RobotState } from '../../fsm/RobotState';
import { ScrapAttackAudio } from '../../sound/ScrapAttackAudio';
import type { RoboMe } from './RoboMe';
import { Ducking } from './states/Ducking';
import { Jumping } from './states/Jumping';
import { Running } from './states/Running';
import { Standing } from './states/Standing';

export class RoboMeStateMachine extends FiniteStateMachine {
  private _owner: RoboMe | null = null;

  private _jumpingState: RobotState | null = null;

  private _runningState: RobotState | null = null;

  private _duckingState: RobotState | null = null;

  private _standingState: RobotState | null = null;

  private _landedOnce = false;

  setOwner(param1: RoboMe): void {
    this._owner = param1;
    this._jumpingState = new Jumping(param1);
    this._runningState = new Running(param1);
    this._duckingState = new Ducking(param1);
    this._standingState = new Standing(param1);
  }

  changeToRunning(): void {
    if (!this._landedOnce) {
      this._landedOnce = true;
      this._owner!.world.requestSoundEffect(ScrapAttackAudio.EXPLOSION_MEDIUM);
    }
    this.changeState(this._runningState);
  }

  changeToJumping(): void {
    this.changeState(this._jumpingState);
  }

  changeToStanding(): void {
    this.changeState(this._standingState);
  }

  changeToDucking(): void {
    if (this._currentState != this._duckingState) {
      this.changeState(this._duckingState);
    }
  }
}
