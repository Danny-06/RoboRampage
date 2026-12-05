// com.miniclip.scrapattack.actions.Aim
import type { Point } from '../../../../../flash/geom/Point';
import { Action } from '../../box2dgame/actions/Action';

export class Aim extends Action {
  static readonly AIM = 'aim';

  target: Point | null = null;

  constructor(param1: Point | null, param2 = 0) {
    super(Aim.AIM, param2);
    this.target = param1;
  }
}
