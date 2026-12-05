// com.miniclip.box2dgame.actions.StopShooting
import type { Point } from '../../../../../flash/geom/Point';
import { Action } from './Action';

export class StopShooting extends Action {
  target: Point | null = null;

  constructor(param1 = 0) {
    super(Action.STOP_SHOOTING, param1);
  }
}
