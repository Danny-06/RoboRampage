// com.miniclip.scrapattack.actors.insanesaw.InsaneSawStateMachine
import type { EnemyRobotState } from '../../fsm/EnemyRobotState';
import { EnemyStateMachine } from '../../fsm/EnemyStateMachine';
import { Charging } from './states/Charging';
import { Defending } from './states/Defending';
import { Excited } from './states/Excited';
import { Following } from './states/Following';
import { Turning } from './states/Turning';

export class InsaneSawStateMachine extends EnemyStateMachine {
  chargingState: EnemyRobotState | null = null;

  defendingState: EnemyRobotState | null = null;

  excitedState: EnemyRobotState | null = null;

  followingState: EnemyRobotState | null = null;

  turningState: Turning | null = null;

  protected override init(): void {
    this.chargingState = new Charging(this.owner!);
    this.defendingState = new Defending(this.owner!);
    this.excitedState = new Excited(this.owner!);
    this.followingState = new Following(this.owner!);
    this.turningState = new Turning(this.owner!, 0);
  }
}
