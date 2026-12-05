// com.miniclip.box2dgame.actions.Walk
import { Action } from './Action';

export class Walk extends Action {
  constructor(param1 = 0) {
    super(Action.WALK, param1);
  }
}
