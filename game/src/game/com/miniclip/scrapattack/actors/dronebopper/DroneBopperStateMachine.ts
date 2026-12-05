// com.miniclip.scrapattack.actors.dronebopper.DroneBopperStateMachine
import { EnemyStateMachine } from '../../fsm/EnemyStateMachine';
import { CargoState } from './states/CargoState';
import { DropState } from './states/DropState';
import { FlyState } from './states/FlyState';

export class DroneBopperStateMachine extends EnemyStateMachine {
  flyState: FlyState | null = null;

  dropState: DropState | null = null;

  cargoState: CargoState | null = null;

  protected override init(): void {
    this.flyState = new FlyState(this.owner!);
    this.dropState = new DropState(this.owner!);
    this.cargoState = new CargoState(this.owner!);
  }
}
