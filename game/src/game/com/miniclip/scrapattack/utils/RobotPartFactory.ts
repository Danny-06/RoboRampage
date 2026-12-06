// com.miniclip.scrapattack.utils.RobotPartFactory
import { as, uint } from '../../../../../flash/as3';
import { Point } from '../../../../../flash/geom/Point';
import Box2D from '../../../../../vendor/box2dweb/box2d.js';
import { CircleDefinition } from '../../box2dgame/types/CircleDefinition';
import type { FixtureDefinition } from '../../box2dgame/types/FixtureDefinition';
import type { Material } from '../../box2dgame/types/Material';
import { RegularPolygonDefinition } from '../../box2dgame/types/RegularPolygonDefinition';
import { Materials } from './Materials';

const { b2Vec2 } = Box2D.Common.Math;
const { b2Body, b2BodyDef } = Box2D.Dynamics;
const { b2RevoluteJoint, b2RevoluteJointDef } = Box2D.Dynamics.Joints;

export class RobotPartFactory {
  createTrunk(
    param1: Box2D.Dynamics.b2World,
    param2: Box2D.Dynamics.b2FixtureDef[],
    param3 = true,
  ): Box2D.Dynamics.b2Body {
    const _loc4_ = new b2BodyDef();
    _loc4_.type = b2Body.b2_dynamicBody;
    _loc4_.fixedRotation = param3;
    _loc4_.allowSleep = false;
    _loc4_.linearDamping = 0.5;
    const _loc5_ = param1.CreateBody(_loc4_);
    const _loc6_ = param2.length;
    let _loc7_ = 0;
    while (_loc7_ < _loc6_) {
      _loc5_.CreateFixture(param2[_loc7_]);
      _loc7_++;
    }
    return _loc5_;
  }

  createWheel(
    param1: Box2D.Dynamics.b2World,
    param2: number,
    param3: number,
    param4: Box2D.Dynamics.b2FilterData,
    param5 = false,
    param6: Material | null = null,
  ): Box2D.Dynamics.b2Body {
    param3 = uint(param3);
    let _loc9_: FixtureDefinition | null = null;
    const _loc7_ = new b2BodyDef();
    _loc7_.type = b2Body.b2_dynamicBody;
    _loc7_.allowSleep = false;
    const _loc8_ = param1.CreateBody(_loc7_);
    if (!param6) {
      param6 = Materials.ROBOT_WHEEL;
    }
    if (param3 < 3) {
      _loc9_ = new CircleDefinition(new Point(0, -param2 / 2), param2 / 2, param6);
    } else {
      _loc9_ = new RegularPolygonDefinition(new Point(0, -param2 / 2), param2 / 2, param3, param6, param5);
    }
    _loc9_.filter = param4.Copy();
    _loc8_.CreateFixture(_loc9_);
    return _loc8_;
  }

  createMotor(
    param1: Box2D.Dynamics.b2World,
    param2: Box2D.Dynamics.b2Body,
    param3: Box2D.Dynamics.b2Body,
    param4: Point,
    param5: Point,
  ): Box2D.Dynamics.Joints.b2RevoluteJoint | null {
    const _loc6_ = new b2RevoluteJointDef();
    _loc6_.bodyA = param2;
    _loc6_.bodyB = param3;
    _loc6_.localAnchorA = new b2Vec2(param4.x, param4.y);
    _loc6_.localAnchorB = new b2Vec2(param5.x, param5.y);
    _loc6_.maxMotorTorque = 500;
    _loc6_.enableMotor = true;
    _loc6_.motorSpeed = 0;
    return as(param1.CreateJoint(_loc6_), b2RevoluteJoint);
  }

  createRevoluteJoint(
    param1: Box2D.Dynamics.b2World,
    param2: Box2D.Dynamics.b2Body,
    param3: Box2D.Dynamics.b2Body,
    param4: Point,
    param5: Point,
  ): Box2D.Dynamics.Joints.b2RevoluteJoint | null {
    const _loc6_ = new b2RevoluteJointDef();
    _loc6_.bodyA = param2;
    _loc6_.bodyB = param3;
    _loc6_.localAnchorA = new b2Vec2(param4.x, param4.y);
    _loc6_.localAnchorB = new b2Vec2(param5.x, param5.y);
    return as(param1.CreateJoint(_loc6_), b2RevoluteJoint);
  }
}
