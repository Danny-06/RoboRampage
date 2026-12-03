package com.miniclip.box2dgame.types
{
   import Box2D.Collision.Shapes.b2CircleShape;
   import Box2D.Common.Math.b2Vec2;
   import flash.geom.Point;
   
   public class CircleDefinition extends FixtureDefinition
   {
      
      private var _circShape:b2CircleShape;
      
      public function CircleDefinition(param1:Point = null, param2:Number = 1, param3:Material = null)
      {
         super();
         if(!param1)
         {
            param1 = new Point(0,0);
         }
         if(!param3)
         {
            param3 = new Material();
         }
         var _loc4_:b2CircleShape = new b2CircleShape(param2);
         _loc4_.SetLocalPosition(new b2Vec2(param1.x,param1.y));
         this.shape = _loc4_;
         this.material = param3;
      }
   }
}

