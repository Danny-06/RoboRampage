// com.miniclip.gameutils.statemachine.State
import { AS3Object } from '../../../../../flash/as3';
import type { FiniteStateMachine } from './FiniteStateMachine';

/** Root of a family with pre-super code (EnemyRobotState), so it extends AS3Object (trap 20). */
export class State extends AS3Object {
  protected _fsm: FiniteStateMachine | null = null;

  enter(param1: FiniteStateMachine): void {
    this._fsm = param1;
  }

  exit(): void {}

  update(_param1: number): void {}
}
