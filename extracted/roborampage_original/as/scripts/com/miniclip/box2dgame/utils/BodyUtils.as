package com.miniclip.box2dgame.utils
{
   import Box2D.Common.Math.b2Vec2;
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2World;
   
   public class BodyUtils
   {
      
      public function BodyUtils()
      {
         super();
      }
      
      public function compensateGravity(param1:b2Body, param2:Number) : void
      {
         var _loc3_:b2World = param1.GetWorld();
         var _loc4_:Number = _loc3_.GetGravity().x * param2;
         var _loc5_:Number = _loc3_.GetGravity().y * param2;
         var _loc6_:b2Vec2 = param1.GetLinearVelocity();
         param1.SetLinearVelocity(new b2Vec2(_loc6_.x - _loc4_,_loc6_.y - _loc5_));
      }
   }
}

