// com.miniclip.box2dgame.types.Kinematics
import { Point } from '../../../../../flash/geom/Point';

export class Kinematics {
  position: Point;

  angle: number;

  linearVelocity: Point;

  angularVelocity: number;

  constructor() {
    this.position = new Point();
    this.angle = 0;
    this.linearVelocity = new Point();
    this.angularVelocity = 0;
  }

  get speed(): number {
    return this.linearVelocity.length;
  }
}
