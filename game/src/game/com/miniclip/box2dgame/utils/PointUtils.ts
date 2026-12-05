// com.miniclip.box2dgame.utils.PointUtils
import type { Point } from '../../../../../flash/geom/Point';

export class PointUtils {
  static isValid(param1: Point): boolean {
    // `x is Number` is always true for a Point's Number fields.
    return !isNaN(param1.x) || !isNaN(param1.y);
  }

  static randomize(param1: Point, param2: number, param3: number, param4 = false): void {
    // As the original: `Math.random() - 0.5 * x`, and the second line uses the new param2.
    param2 = Math.random() - 0.5 * param2;
    param3 = Math.random() - 0.5 * param2;
    if (!param4) {
      param1.x *= 1 + param2;
      param1.y *= 1 + param3;
    } else {
      param1.x += param2;
      param1.y += param3;
    }
  }
}
