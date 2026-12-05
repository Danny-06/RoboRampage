// com.miniclip.scrapattack.actors.blimps.states.Travelling
import type { Point } from '../../../../../../../flash/geom/Point';
import { Fly } from '../../../../box2dgame/actions/Fly';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import { Shield } from '../../../actions/Shield';
import type { EnemyRobot } from '../../EnemyRobot';
import { BlimpState } from './BlimpState';

export class Travelling extends BlimpState {
  constructor(param1: EnemyRobot) {
    super(param1, 'travelling');
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    const _loc2_ = this._owner.position.x + this._owner.orientation * 5;
    const _loc3_ = this._owner.position.x + this._owner.orientation * 8;
    const terrain = this._owner.terrain!;
    const _loc4_ = terrain.surface.highestElevation + terrain.position.y - 10;
    let _loc5_ = Math.max(_loc4_ - 10, this._owner.actionZone!.top + 2);
    if (_loc5_ > _loc4_) {
      _loc5_ = Math.max(_loc4_ - 10, this._owner.actionZone!.top);
    }
    this._owner.performAction(new Fly(this.findTargetLocation(_loc2_, _loc3_, _loc4_, _loc5_), 2));
    this._owner.performAction(new Shield(true));
  }

  override update(param1: number): void {
    super.update(param1);
    const _loc2_: Point = this._owner.navigator.targetLocation!;
    if (_loc2_.subtract(this._owner.position).length < 1) {
      this._fsm!.changeState(this.fsm.deployingState);
    }
  }

  override takeDamage(param1: number): number {
    if (this.elapsed > 120) {
      this._fsm!.changeState(this.fsm.deployingState);
    }
    return param1;
  }
}
