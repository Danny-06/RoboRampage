// com.miniclip.box2dgame.types.CircleDefinition
import { Point } from '../../../../../flash/geom/Point';
import Box2D from '../../../../../vendor/box2dweb/box2d.js';
import { FixtureDefinition } from './FixtureDefinition';
import { Material } from './Material';

const { b2CircleShape } = Box2D.Collision.Shapes;
const { b2Vec2 } = Box2D.Common.Math;

export class CircleDefinition extends FixtureDefinition {
  private _circShape: Box2D.Collision.Shapes.b2CircleShape | null = null;

  constructor(param1: Point | null = null, param2 = 1, param3: Material | null = null) {
    super();
    if (!param1) {
      param1 = new Point(0, 0);
    }
    if (!param3) {
      param3 = new Material();
    }
    const _loc4_ = new b2CircleShape(param2);
    _loc4_.SetLocalPosition(new b2Vec2(param1.x, param1.y));
    this.shape = _loc4_;
    this.material = param3;
  }
}
