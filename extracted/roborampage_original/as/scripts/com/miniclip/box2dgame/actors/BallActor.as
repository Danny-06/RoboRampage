package com.miniclip.box2dgame.actors
{
   import Box2D.Collision.Shapes.b2CircleShape;
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2BodyDef;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2FixtureDef;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.types.BodyTypes;
   import com.miniclip.box2dgame.types.Material;
   import flash.geom.Point;
   
   public class BallActor extends BaseActor
   {
      
      private var _position:Point;
      
      private var _radius:Number;
      
      private var _material:Material;
      
      public function BallActor(param1:World, param2:Point, param3:Number = 1, param4:Material = null)
      {
         if(!param2)
         {
            param2 = new Point(0,0);
         }
         this._position = param2;
         this._radius = param3;
         if(!param4)
         {
            param4 = new Material();
         }
         this._material = param4;
         super(param1);
      }
      
      override protected function createBodies(param1:b2FilterData) : void
      {
         var _loc2_:b2BodyDef = null;
         _loc2_ = new b2BodyDef();
         _loc2_.position.Set(this._position.x,this._position.y);
         if(this._material.density > 0)
         {
            _loc2_.type = BodyTypes.DYNAMIC;
         }
         var _loc3_:b2FixtureDef = new b2FixtureDef();
         _loc3_.density = this._material.density;
         _loc3_.friction = this._material.friction;
         _loc3_.restitution = this._material.restitution;
         _loc3_.shape = new b2CircleShape(this._radius);
         _loc3_.filter = param1;
         var _loc4_:b2Body = _world.world.CreateBody(_loc2_);
         _loc4_.CreateFixture(_loc3_);
         addBody(_loc4_);
      }
   }
}

