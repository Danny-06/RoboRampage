// com.miniclip.scrapattack.actors.dronebopper.states.FlyState
// exit() removes the drone from the world and does not call super.exit(), as in the original.
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { DroneBopperState } from './DroneBopperState';

export class FlyState extends DroneBopperState {
  constructor(param1: EnemyRobot) {
    super(param1, 'fly', 6);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.cargoState;
    const terrain = this._owner.terrain!;
    this._flyTarget.x = this._owner.orientation == 1 ? terrain.position.x + terrain.surface.width : 0;
    this._flyTarget.y = this._owner.target!.position.y - 15;
  }

  override exit(): void {
    this._owner.world.removeActor(this._owner);
  }
}
