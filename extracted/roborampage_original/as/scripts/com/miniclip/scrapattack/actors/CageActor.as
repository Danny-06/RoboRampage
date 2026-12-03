package com.miniclip.scrapattack.actors
{
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2BodyDef;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2Fixture;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.BaseActor;
   import com.miniclip.box2dgame.types.ContactNotification;
   import com.miniclip.box2dgame.types.Material;
   import com.miniclip.box2dgame.types.PolygonDefinition;
   import com.miniclip.scrapattack.utils.CategoryBits;
   import com.miniclip.terraingame.actors.TerrainActor;
   import flash.geom.Point;
   import flash.geom.Rectangle;
   
   public class CageActor extends BaseActor
   {
      
      private var _leftWall:b2Fixture;
      
      private var _rightWall:b2Fixture;
      
      private var _ceiling:b2Fixture;
      
      private var _bottom:b2Fixture;
      
      private var _leftBlock:b2Fixture;
      
      private var _rightBlock:b2Fixture;
      
      private var _body:b2Body;
      
      private var _rectangle:Rectangle;
      
      public var blockWidth:Number = 4;
      
      public function CageActor(param1:World, param2:Rectangle)
      {
         this._rectangle = param2;
         super(param1);
         _health = -1;
      }
      
      override protected function onCollision(param1:ContactNotification) : void
      {
         if(param1.fixtureA == this._bottom)
         {
            if(!(param1.actorB is TerrainActor))
            {
               _world.destroyActor(param1.actorB);
            }
         }
      }
      
      override protected function createBodies(param1:b2FilterData) : void
      {
         var _loc2_:b2BodyDef = new b2BodyDef();
         this._body = _world.world.CreateBody(_loc2_);
         addBody(this._body);
         this.reBuild();
      }
      
      public function reBuild() : void
      {
         clearFixtures(this._body);
         var _loc1_:Material = new Material(0,0,0);
         var _loc2_:Number = this.blockWidth;
         var _loc3_:Rectangle = this._rectangle.clone();
         _loc3_.left -= this.blockWidth;
         _loc3_.right += this.blockWidth;
         var _loc4_:PolygonDefinition = new PolygonDefinition([new Point(_loc3_.left - _loc2_,_loc3_.top - _loc2_),new Point(_loc3_.right + _loc2_,_loc3_.top - _loc2_),new Point(_loc3_.right + _loc2_,_loc3_.top),new Point(_loc3_.left - _loc2_,_loc3_.top)],_loc1_);
         _loc4_.filter.categoryBits = CategoryBits.CAGE;
         var _loc5_:PolygonDefinition = new PolygonDefinition([new Point(_loc3_.left - _loc2_,_loc3_.top),new Point(_loc3_.left,_loc3_.top),new Point(_loc3_.left,_loc3_.bottom),new Point(_loc3_.left - _loc2_,_loc3_.bottom)],_loc1_);
         _loc5_.filter.categoryBits = CategoryBits.CAGE;
         var _loc6_:PolygonDefinition = new PolygonDefinition([new Point(_loc3_.right,_loc3_.top),new Point(_loc3_.right + _loc2_,_loc3_.top),new Point(_loc3_.right + _loc2_,_loc3_.bottom),new Point(_loc3_.right,_loc3_.bottom)],_loc1_);
         _loc6_.filter.categoryBits = CategoryBits.CAGE;
         var _loc7_:PolygonDefinition = new PolygonDefinition([new Point(_loc3_.left - _loc2_,_loc3_.bottom),new Point(_loc3_.right + _loc2_,_loc3_.bottom),new Point(_loc3_.right + _loc2_,_loc3_.bottom + _loc2_),new Point(_loc3_.left - _loc2_,_loc3_.bottom + _loc2_)],_loc1_);
         _loc7_.filter.categoryBits = CategoryBits.CAGE;
         var _loc8_:PolygonDefinition = new PolygonDefinition([new Point(_loc3_.left,_loc3_.top),new Point(_loc3_.left + this.blockWidth,_loc3_.top),new Point(_loc3_.left + this.blockWidth,_loc3_.bottom),new Point(_loc3_.left,_loc3_.bottom)],_loc1_);
         _loc8_.filter.categoryBits = CategoryBits.CAGE;
         var _loc9_:PolygonDefinition = new PolygonDefinition([new Point(_loc3_.right - this.blockWidth,_loc3_.top),new Point(_loc3_.right,_loc3_.top),new Point(_loc3_.right,_loc3_.bottom),new Point(_loc3_.right - this.blockWidth,_loc3_.bottom)],_loc1_);
         _loc9_.filter.categoryBits = CategoryBits.CAGE;
         _loc8_.filter.maskBits = CategoryBits.HERO + CategoryBits.HERO_AMMO;
         _loc9_.filter.maskBits = CategoryBits.HERO + CategoryBits.HERO_AMMO;
         var _loc10_:PolygonDefinition = new PolygonDefinition([new Point(_loc3_.left,_loc3_.top),new Point(_loc3_.left + this.blockWidth / 2,_loc3_.top),new Point(_loc3_.left + this.blockWidth / 2,_loc3_.bottom),new Point(_loc3_.left,_loc3_.bottom)],_loc1_);
         _loc10_.filter.categoryBits = CategoryBits.CAGE;
         var _loc11_:PolygonDefinition = new PolygonDefinition([new Point(_loc3_.right - this.blockWidth / 2,_loc3_.top),new Point(_loc3_.right,_loc3_.top),new Point(_loc3_.right,_loc3_.bottom),new Point(_loc3_.right - this.blockWidth / 2,_loc3_.bottom)],_loc1_);
         _loc11_.filter.categoryBits = CategoryBits.CAGE;
         _loc10_.filter.maskBits = CategoryBits.DEBRIS;
         _loc11_.filter.maskBits = CategoryBits.DEBRIS;
         this._leftWall = this._body.CreateFixture(_loc5_);
         this._rightWall = this._body.CreateFixture(_loc6_);
         this._ceiling = this._body.CreateFixture(_loc4_);
         this._bottom = this._body.CreateFixture(_loc7_);
         this._leftBlock = this._body.CreateFixture(_loc8_);
         this._rightBlock = this._body.CreateFixture(_loc9_);
         var _loc12_:b2Fixture = this._body.CreateFixture(_loc10_);
         var _loc13_:b2Fixture = this._body.CreateFixture(_loc11_);
      }
      
      public function get rectangle() : Rectangle
      {
         return this._rectangle;
      }
   }
}

