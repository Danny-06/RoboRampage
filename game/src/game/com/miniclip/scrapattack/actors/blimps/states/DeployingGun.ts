// com.miniclip.scrapattack.actors.blimps.states.DeployingGun
import { Point } from '../../../../../../../flash/geom/Point';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import { Aim } from '../../../actions/Aim';
import { Shield } from '../../../actions/Shield';
import { ScrapAttackAudio } from '../../../sound/ScrapAttackAudio';
import type { EnemyRobot } from '../../EnemyRobot';
import { BlimpState } from './BlimpState';

export class DeployingGun extends BlimpState {
  constructor(param1: EnemyRobot) {
    super(param1, 'deploying_gun', 72);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.attackState;
    this._owner.performAction(new Aim(this._owner.position.add(new Point(10 * this._owner.orientation, 2))));
    this._owner.performAction(new Shield(false));
    this._character.world.requestSoundEffect(ScrapAttackAudio.BLIMP_REVEALING_WEAPON);
  }
}
