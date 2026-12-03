package com.miniclip.scrapattack.utils
{
   import Box2D.Common.Math.b2Vec2;
   import Box2D.Dynamics.Joints.b2RevoluteJoint;
   import Box2D.Dynamics.Joints.b2RevoluteJointDef;
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2BodyDef;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2FixtureDef;
   import Box2D.Dynamics.b2World;
   import com.miniclip.box2dgame.types.CircleDefinition;
   import com.miniclip.box2dgame.types.FixtureDefinition;
   import com.miniclip.box2dgame.types.Material;
   import com.miniclip.box2dgame.types.RegularPolygonDefinition;
   import flash.geom.Point;
   
   public class RobotPartFactory
   {
      
      public function RobotPartFactory()
      {
         super();
      }
      
      public function createTrunk(param1:b2World, param2:Vector.<b2FixtureDef>, param3:Boolean = true) : b2Body
      {
         var _loc4_:b2BodyDef = new b2BodyDef();
         _loc4_.type = b2Body.b2_dynamicBody;
         _loc4_.fixedRotation = param3;
         _loc4_.allowSleep = false;
         _loc4_.linearDamping = 0.5;
         var _loc5_:b2Body = param1.CreateBody(_loc4_);
         var _loc6_:uint = param2.length;
         var _loc7_:int = 0;
         while(_loc7_ < _loc6_)
         {
            _loc5_.CreateFixture(param2[_loc7_]);
            _loc7_++;
         }
         return _loc5_;
      }
      
      public function createWheel(param1:b2World, param2:Number, param3:uint, param4:b2FilterData, param5:Boolean = false, param6:Material = null) : b2Body
      {
         var _loc9_:FixtureDefinition = null;
         var _loc7_:b2BodyDef = new b2BodyDef();
         _loc7_.type = b2Body.b2_dynamicBody;
         _loc7_.allowSleep = false;
         var _loc8_:b2Body = param1.CreateBody(_loc7_);
         if(!param6)
         {
            param6 = Materials.ROBOT_WHEEL;
         }
         if(param3 < 3)
         {
            _loc9_ = new CircleDefinition(new Point(0,-param2 / 2),param2 / 2,param6);
         }
         else
         {
            _loc9_ = new RegularPolygonDefinition(new Point(0,-param2 / 2),param2 / 2,param3,param6,param5);
         }
         _loc9_.filter = param4.Copy();
         _loc8_.CreateFixture(_loc9_);
         return _loc8_;
      }
      
      public function createMotor(param1:b2World, param2:b2Body, param3:b2Body, param4:Point, param5:Point) : b2RevoluteJoint
      {
         var _loc6_:b2RevoluteJointDef = new b2RevoluteJointDef();
         _loc6_.bodyA = param2;
         _loc6_.bodyB = param3;
         _loc6_.localAnchorA = new b2Vec2(param4.x,param4.y);
         _loc6_.localAnchorB = new b2Vec2(param5.x,param5.y);
         _loc6_.maxMotorTorque = 500;
         _loc6_.enableMotor = true;
         _loc6_.motorSpeed = 0;
         return param1.CreateJoint(_loc6_) as b2RevoluteJoint;
      }
      
      public function createRevoluteJoint(param1:b2World, param2:b2Body, param3:b2Body, param4:Point, param5:Point) : b2RevoluteJoint
      {
         var _loc6_:b2RevoluteJointDef = new b2RevoluteJointDef();
         _loc6_.bodyA = param2;
         _loc6_.bodyB = param3;
         _loc6_.localAnchorA = new b2Vec2(param4.x,param4.y);
         _loc6_.localAnchorB = new b2Vec2(param5.x,param5.y);
         return param1.CreateJoint(_loc6_) as b2RevoluteJoint;
      }
   }
}

