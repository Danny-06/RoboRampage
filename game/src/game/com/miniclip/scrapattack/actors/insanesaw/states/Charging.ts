// com.miniclip.scrapattack.actors.insanesaw.states.Charging
import { Run } from '../../../../box2dgame/actions/Run';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import { Shield } from '../../../actions/Shield';
import type { EnemyRobot } from '../../EnemyRobot';
import { SpinSaw } from '../actions/SpinSaw';
import { InsaneSawState } from './InsaneSawState';

export class Charging extends InsaneSawState {
  constructor(param1: EnemyRobot) {
    super(param1, 'charging');
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this._character.performAction(new Shield(false));
    this._character.performAction(new SpinSaw(true));
  }

  override update(param1: number): void {
    super.update(param1);
    if (!this._owner.target) {
      return;
    }
    const _loc2_ = this._owner.target.position.x - this._owner.position.x;
    if (this._owner.orientation / _loc2_ < 0) {
      this.fsm.turningState!.orientation = -this._owner.orientation;
      this._fsm!.changeState(this.fsm.turningState);
      return;
    }
    if (Math.abs(_loc2_) > this._owner.sawConfig.followingThreshold + (Math.random() * 2 - 1)) {
      this._fsm!.changeState(this.fsm.followingState);
      return;
    }
    this._character.performAction(new Run(this._owner.orientation));
  }
}
