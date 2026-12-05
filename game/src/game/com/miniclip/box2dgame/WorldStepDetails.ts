// com.miniclip.box2dgame.WorldStepDetails
import { int } from '../../../../flash/as3';

export class WorldStepDetails {
  dt: number = NaN;

  velocityIterations = 0;

  positionIterations = 0;

  constructor(param1 = 0.03333333333333333, param2 = 10, param3 = 10) {
    this.dt = param1;
    this.velocityIterations = int(param2);
    this.positionIterations = int(param3);
  }
}
