// com.miniclip.box2dgame.types.BoxDefinition
import type { Rectangle } from '../../../../../flash/geom/Rectangle';
import Box2D from '../../../../../vendor/box2dweb/box2d.js';
import { FixtureDefinition } from './FixtureDefinition';
import { Material } from './Material';

const { b2PolygonShape } = Box2D.Collision.Shapes;
const { b2Vec2 } = Box2D.Common.Math;

export class BoxDefinition extends FixtureDefinition {
  constructor(param1: Rectangle, param2: Material | null = null) {
    super();
    if (!param2) {
      param2 = new Material();
    }
    const _loc3_ = new b2PolygonShape();
    const _loc4_: Box2D.Common.Math.b2Vec2[] = [];
    _loc4_.push(new b2Vec2(param1.left, param1.top));
    _loc4_.push(new b2Vec2(param1.right, param1.top));
    _loc4_.push(new b2Vec2(param1.right, param1.bottom));
    _loc4_.push(new b2Vec2(param1.left, param1.bottom));
    _loc3_.SetAsVector(_loc4_);
    this.shape = _loc3_;
    this.material = param2;
  }
}
