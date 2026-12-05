// com.miniclip.box2dgame.actions.Turn
import { Action } from './Action';

export class Turn extends Action {
  constructor(param1 = 0) {
    super(Action.TURN, param1);
  }
}
