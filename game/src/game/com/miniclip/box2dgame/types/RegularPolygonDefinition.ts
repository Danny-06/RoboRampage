// com.miniclip.box2dgame.types.RegularPolygonDefinition
import { preSuper, uint } from '../../../../../flash/as3';
import { Point } from '../../../../../flash/geom/Point';
import type { Material } from './Material';
import { PolygonDefinition } from './PolygonDefinition';

export class RegularPolygonDefinition extends PolygonDefinition {
  private _broken!: boolean;

  constructor(
    param1: Point | null = null,
    param2 = 1,
    param3 = 3,
    param4: Material | null = null,
    param5 = false,
  ) {
    preSuper(new.target, (self) => {
      self._broken = param5;
    });
    if (!param1) {
      param1 = new Point(0, 0);
    }
    // The original calls this.getVertices(...) in the argument of super(...), after setting _broken; JavaScript
    // allows no `this` there, so the method's body is a function given _broken.
    super(getVertices(param5, param1, param2, uint(param3)), param4);
  }

  private getVertices(param1: Point, param2: number, param3: number): Point[] {
    return getVertices(this._broken, param1, param2, param3);
  }
}

function getVertices(broken: boolean, param1: Point, param2: number, param3: number): Point[] {
  let _loc6_ = NaN;
  let _loc7_ = NaN;
  let _loc8_ = NaN;
  const _loc4_: Point[] = [];
  if (param3 < 3) {
    param3 = 3;
  }
  let _loc5_ = 0;
  while (_loc5_ < param3) {
    _loc6_ = ((2 * Math.PI) / param3) * _loc5_;
    _loc7_ = Math.cos(_loc6_) * param2 + param1.x;
    _loc8_ = Math.sin(_loc6_) * param2 + param1.y;
    _loc4_.push(new Point(_loc7_, _loc8_));
    _loc5_++;
  }
  if (broken) {
    _loc4_.shift();
  }
  return _loc4_;
}
