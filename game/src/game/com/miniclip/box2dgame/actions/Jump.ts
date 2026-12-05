// com.miniclip.box2dgame.actions.Jump
import { Action } from './Action';

export class Jump extends Action {
  factor: number = NaN;

  constructor(param1 = 0, param2 = 1) {
    super(Action.JUMP, param1);
    this.factor = param2;
  }
}
