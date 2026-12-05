// com.miniclip.scrapattack.actors.blimps.states.RetractingGun
//
// The constructor sends Shield(false) to the blimp, as the original does: the machine makes its states in
// Blimp's constructor (setOwner → init), after the blimp's body exists.
import { Point } from '../../../../../../../flash/geom/Point';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import { Aim } from '../../../actions/Aim';
import { Shield } from '../../../actions/Shield';
import { ScrapAttackAudio } from '../../../sound/ScrapAttackAudio';
import type { EnemyRobot } from '../../EnemyRobot';
import { BlimpState } from './BlimpState';

export class RetractingGun extends BlimpState {
  constructor(param1: EnemyRobot) {
    super(param1, 'retracting_gun', 72);
    this._owner.performAction(new Shield(false));
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.getNextState();
    this._owner.performAction(
      new Aim(this._character.position.add(new Point(10 * this._owner.orientation, 2))),
    );
    this._character.world.requestSoundEffect(ScrapAttackAudio.BLIMP_RETRACTING_WEAPON);
  }

  private getNextState(): BlimpState | null {
    let _loc1_: BlimpState | null = null;
    const _loc2_ = this._owner.target!.position.x - this._owner.position.x;
    if (_loc2_ / this._owner.orientation > 0) {
      if (Math.abs(_loc2_) > 2 && Math.random() < 0.6) {
        _loc1_ = this.fsm.preBombingState;
      } else {
        _loc1_ = this.fsm.travellingState;
      }
    } else {
      _loc1_ = this.fsm.travellingState;
    }
    return _loc1_;
  }
}
