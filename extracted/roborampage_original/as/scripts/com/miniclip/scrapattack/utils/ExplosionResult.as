package com.miniclip.scrapattack.utils
{
   import Box2D.Common.Math.b2Vec2;
   import Box2D.Dynamics.b2Body;
   
   public class ExplosionResult
   {
      
      public var body:b2Body;
      
      public var force:b2Vec2;
      
      public var location:b2Vec2;
      
      public function ExplosionResult(param1:b2Body, param2:b2Vec2, param3:b2Vec2)
      {
         super();
         this.body = param1;
         this.force = param2;
         this.location = param3;
      }
   }
}

