// com.miniclip.box2dgame.utils.BodyUtils
import Box2D from '../../../../../vendor/box2dweb/box2d.js';

const { b2Vec2 } = Box2D.Common.Math;

export class BodyUtils {
  compensateGravity(param1: Box2D.Dynamics.b2Body, param2: number): void {
    const _loc3_ = param1.GetWorld();
    const _loc4_ = _loc3_.GetGravity().x * param2;
    const _loc5_ = _loc3_.GetGravity().y * param2;
    const _loc6_ = param1.GetLinearVelocity();
    param1.SetLinearVelocity(new b2Vec2(_loc6_.x - _loc4_, _loc6_.y - _loc5_));
  }
}
