// com.miniclip.box2dgame.actions.Fly
import { preSuper } from '../../../../../flash/as3';
import type { Point } from '../../../../../flash/geom/Point';
import { Action } from './Action';

export class Fly extends Action {
  targetLocation!: Point;

  speed!: number;

  constructor(param1: Point, param2: number) {
    let _loc3_ = 0;
    if (param1.x > 0) {
      _loc3_ = 1;
    }
    if (param1.x < 0) {
      _loc3_ = -1;
    }
    preSuper(new.target, (self) => {
      self.targetLocation = param1;
      self.speed = param2;
    });
    super(Action.FLY, _loc3_);
  }
}
