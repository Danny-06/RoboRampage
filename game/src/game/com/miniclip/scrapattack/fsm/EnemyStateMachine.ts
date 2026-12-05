// com.miniclip.scrapattack.fsm.EnemyStateMachine
import { FiniteStateMachine } from '../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../actors/EnemyRobot';

export class EnemyStateMachine extends FiniteStateMachine {
  private _owner: EnemyRobot | null = null;

  setOwner(param1: EnemyRobot): void {
    this._owner = param1;
    this.init();
  }

  protected init(): void {}

  get owner(): EnemyRobot | null {
    return this._owner;
  }
}
