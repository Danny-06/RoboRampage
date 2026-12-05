// com.miniclip.scrapattack.actors.dronebopper.states.CargoState
import { Point } from '../../../../../../../flash/geom/Point';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { DroneBopperState } from './DroneBopperState';

export class CargoState extends DroneBopperState {
  constructor(param1: EnemyRobot) {
    super(param1, 'cargo', 5);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.dropState;
    const terrain = this._owner.terrain!;
    this._owner.setPosition(new Point(0, terrain.surface.highestElevation + terrain.position.y - 15));
    this._owner.setLinearVelocity(new Point(0, 0));
  }

  override navigate(param1: number): void {
    const terrain = this._owner.terrain!;
    this._flyTarget.x = this._owner.target!.position.x;
    this._flyTarget.y = terrain.surface.highestElevation + terrain.position.y - 12;
    super.navigate(param1);
  }
}
