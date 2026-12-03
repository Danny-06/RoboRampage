package com.miniclip.box2dgame.types
{
   import Box2D.Collision.Shapes.b2PolygonShape;
   import Box2D.Common.Math.b2Vec2;
   import flash.geom.Rectangle;
   
   public class BoxDefinition extends FixtureDefinition
   {
      
      public function BoxDefinition(param1:Rectangle, param2:Material = null)
      {
         super();
         if(!param2)
         {
            param2 = new Material();
         }
         var _loc3_:b2PolygonShape = new b2PolygonShape();
         var _loc4_:Vector.<b2Vec2> = new Vector.<b2Vec2>();
         _loc4_.push(new b2Vec2(param1.left,param1.top));
         _loc4_.push(new b2Vec2(param1.right,param1.top));
         _loc4_.push(new b2Vec2(param1.right,param1.bottom));
         _loc4_.push(new b2Vec2(param1.left,param1.bottom));
         _loc3_.SetAsVector(_loc4_);
         this.shape = _loc3_;
         this.material = param2;
      }
   }
}

