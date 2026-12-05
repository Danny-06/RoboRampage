// com.miniclip.scrapattack.actors.crazygun.states.Following
// `calculate` is empty and never called, as in the original.
import { Walk } from '../../../../box2dgame/actions/Walk';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { CrazyGunState } from './CrazyGunState';

export class Following extends CrazyGunState {
  constructor(param1: EnemyRobot) {
    super(param1, 'walking');
  }

  private calculate(): void {}

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
  }

  protected override applyTargetRules(): void {
    const config = this._owner.crazyGunConfig;
    if (this._distanceToTarget < config.retreatDistance && this._owner.canRetreat()) {
      if (this._distanceToTarget < config.criticalDistance) {
        this._fsm!.changeState(this.fsm.attackingState);
      } else {
        this._character.performAction(new Walk(-this._owner.orientation));
      }
    } else if (this._distanceToTarget < config.shootingDistance) {
      this._fsm!.changeState(this.fsm.cockingState);
    } else {
      if (!this._orientedToTarget) {
        this.fsm.turningState!.orientation = -this._owner.orientation;
        this._fsm!.changeState(this.fsm.turningState);
        return;
      }
      if (this._distanceToTarget < config.granadeDistance && this._owner.canRetreat()) {
        if (Math.random() < 0.3) {
          this._fsm!.changeState(this.fsm.throwingState);
        }
      } else {
        this._character.performAction(new Walk(this._owner.orientation));
      }
    }
  }
}
