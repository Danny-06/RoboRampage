// com.miniclip.scrapattack.actors.insanesaw.states.Excited
import { Walk } from '../../../../box2dgame/actions/Walk';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import { Shield } from '../../../actions/Shield';
import { ScrapAttackAudio } from '../../../sound/ScrapAttackAudio';
import type { EnemyRobot } from '../../EnemyRobot';
import { SpinSaw } from '../actions/SpinSaw';
import { InsaneSawState } from './InsaneSawState';

export class Excited extends InsaneSawState {
  constructor(param1: EnemyRobot) {
    super(param1, 'excited', 48);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.chargingState;
    this._character.performAction(new Walk(0));
    this._character.performAction(new Shield(false));
    this._character.performAction(new SpinSaw(false));
    this._character.world.requestSoundEffect(ScrapAttackAudio.INSANE_SAW_CACKLE);
  }
}
