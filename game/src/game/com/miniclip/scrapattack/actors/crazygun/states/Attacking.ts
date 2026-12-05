// com.miniclip.scrapattack.actors.crazygun.states.Attacking
import { as } from '../../../../../../../flash/as3';
import { Point } from '../../../../../../../flash/geom/Point';
import { Shoot } from '../../../../box2dgame/actions/Shoot';
import { StopShooting } from '../../../../box2dgame/actions/StopShooting';
import { Walk } from '../../../../box2dgame/actions/Walk';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import { Aim } from '../../../actions/Aim';
import type { EnemyRobot } from '../../EnemyRobot';
import { CrazyGun } from '../CrazyGun';
import { CrazyGunState } from './CrazyGunState';

export class Attacking extends CrazyGunState {
  constructor(param1: EnemyRobot) {
    super(param1, 'attacking', 120);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.cacklingState;
  }

  protected override applyTargetRules(): void {
    if (!this._orientedToTarget) {
      this.fsm.turningState!.orientation = -this._owner.orientation;
      this._fsm!.changeState(this.fsm.turningState);
      return;
    }
    if (this._owner.canRetreat() == false) {
      this._character.performAction(new Walk(this._owner.orientation));
    } else if (
      this._distanceToTarget < this._owner.crazyGunConfig.retreatDistance &&
      this._owner.canRetreat()
    ) {
      this._character.performAction(new Walk(-this._owner.orientation));
    } else {
      this._character.performAction(new Walk(0));
    }
    const _loc1_ = this._owner.target!.position.subtract(new Point(0, 2));
    const _loc2_ = this.duration - 15;
    if (this.elapsed < _loc2_) {
      this._character.performAction(new Aim(_loc1_));
      this._character.performAction(new Shoot(_loc1_));
    } else if (this.elapsed == _loc2_) {
      if (as(this._character, CrazyGun)!.weapon.isShooting) {
        this._character.performAction(new StopShooting());
      }
      this._character.performAction(
        new Aim(this._character.position.add(new Point(10 * this._owner.orientation, -0.5))),
      );
    }
  }
}
