package com.miniclip.scrapattack.actors.robomedefeated
{
   import Box2D.Collision.Shapes.b2CircleShape;
   import Box2D.Common.Math.b2Vec2;
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2BodyDef;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2FixtureDef;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.BaseActor;
   import com.miniclip.box2dgame.types.BodyTypes;
   import com.miniclip.scrapattack.utils.CategoryBits;
   import flash.geom.Point;
   
   public class RoboMeDefeated extends BaseActor
   {
      
      private var _elapsed:Number = 0;
      
      private var _position:Point;
      
      private var _lifeTime:Number = 16;
      
      public function RoboMeDefeated(param1:World, param2:Point)
      {
         this._position = param2;
         var _loc3_:b2FilterData = new b2FilterData();
         _loc3_.categoryBits = CategoryBits.HERO;
         super(param1,_loc3_);
         symbolID = "RoboMeDefeated";
         _health = -1;
      }
      
      override protected function createBodies(param1:b2FilterData) : void
      {
         var _loc2_:b2BodyDef = new b2BodyDef();
         _loc2_.position.Set(this._position.x,this._position.y);
         _loc2_.type = BodyTypes.DYNAMIC;
         _loc2_.fixedRotation = true;
         var _loc3_:b2FixtureDef = new b2FixtureDef();
         _loc3_.density = 5;
         _loc3_.friction = 0.5;
         _loc3_.restitution = 0.1;
         var _loc4_:b2CircleShape = new b2CircleShape(1);
         _loc4_.SetLocalPosition(new b2Vec2(0,-1));
         _loc3_.shape = _loc4_;
         _loc3_.filter = param1;
         var _loc5_:b2Body = _world.world.CreateBody(_loc2_);
         _loc5_.CreateFixture(_loc3_);
         addBody(_loc5_);
      }
      
      override public function step(param1:Number) : void
      {
         super.step(param1);
         if(this._elapsed >= this._lifeTime)
         {
            _world.removeActor(this);
         }
         this._elapsed += param1;
      }
      
      override protected function onAddedToWorld() : void
      {
      }
   }
}

