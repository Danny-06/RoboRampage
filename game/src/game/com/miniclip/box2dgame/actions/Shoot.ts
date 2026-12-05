// com.miniclip.box2dgame.actions.Shoot
import type { Point } from '../../../../../flash/geom/Point';
import { Action } from './Action';

export class Shoot extends Action {
  target: Point | null = null;

  constructor(param1: Point | null, param2 = 0) {
    super(Action.SHOOT, param2);
    this.target = param1;
  }
}
