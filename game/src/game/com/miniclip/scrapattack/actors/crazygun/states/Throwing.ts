// com.miniclip.scrapattack.actors.crazygun.states.Throwing
import { as } from '../../../../../../../flash/as3';
import { Walk } from '../../../../box2dgame/actions/Walk';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import { ScrapAttackAudio } from '../../../sound/ScrapAttackAudio';
import type { EnemyRobot } from '../../EnemyRobot';
import { CrazyGun } from '../CrazyGun';
import { CrazyGunState } from './CrazyGunState';

export class Throwing extends CrazyGunState {
  private _armed = false;

  constructor(param1: EnemyRobot) {
    super(param1, 'throwing', 72);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.cacklingState;
    this._character.performAction(new Walk(0));
    this._armed = true;
    this._character.world.requestSoundEffect(ScrapAttackAudio.CRAZY_GUN_THROWING_GRENADE);
  }

  override update(param1: number): void {
    super.update(param1);
    if (this.elapsed > 45 && this._armed) {
      as(this._character, CrazyGun)!.throwGranade();
      this._armed = false;
    }
  }

  override exit(): void {
    this._character.performAction(new Walk(this._owner.orientation));
    super.exit();
  }
}
