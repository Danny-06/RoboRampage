package com.miniclip.scrapattack.actors
{
   import Box2D.Dynamics.Contacts.b2ContactEdge;
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2BodyDef;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2Fixture;
   import Box2D.Dynamics.b2FixtureDef;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.BaseActor;
   import com.miniclip.box2dgame.types.BodyTypes;
   import com.miniclip.scrapattack.utils.CategoryBits;
   import com.miniclip.terraingame.actors.TerrainActor;
   import com.miniclip.terraingame.actors.TerrainAwareActor;
   import flash.geom.Point;
   
   public class Debris extends BaseActor implements TerrainAwareActor
   {
      
      private static var instanceCount:int = 0;
      
      private var _terrain:TerrainActor;
      
      private var _fixtureDefinitions:Vector.<b2FixtureDef>;
      
      private var _initialVelocity:Point;
      
      private var _initialPosition:Point;
      
      private var _initialAngularSpeed:Number;
      
      private var _prevPosition:Point;
      
      private var _damagePoints:Number;
      
      private var _frmcnt:int = 0;
      
      private var _id:int = 0;
      
      private var _speedThreshold:Number;
      
      private var _minLifeSpan:Number;
      
      public function Debris(param1:String, param2:World, param3:TerrainActor, param4:Vector.<b2FixtureDef>, param5:Point, param6:Point, param7:Number, param8:Number = 0, param9:Number = 10, param10:Number = 1)
      {
         this._speedThreshold = param10;
         this._minLifeSpan = param9;
         this._terrain = param3;
         this._initialPosition = param5.clone();
         this._initialVelocity = param6.clone();
         this._initialAngularSpeed = param7;
         this._fixtureDefinitions = param4;
         this._damagePoints = param8;
         super(param2,null);
         this.symbolID = param1;
         _health = 0;
         this._id = instanceCount;
         var _loc12_:int = int(instanceCount + 1);
         instanceCount = _loc12_;
      }
      
      override protected function createBodies(param1:b2FilterData) : void
      {
         var _loc2_:b2BodyDef = new b2BodyDef();
         _loc2_.type = BodyTypes.DYNAMIC;
         _loc2_.linearVelocity = point2b2Vect2(this._initialVelocity);
         _loc2_.angularVelocity = this._initialAngularSpeed;
         _loc2_.position.Set(this._initialPosition.x,this._initialPosition.y);
         _loc2_.linearVelocity.Set(this._initialVelocity.x,this._initialVelocity.y);
         var _loc3_:b2Body = _world.world.CreateBody(_loc2_);
         this.createFixtures(_loc3_,this._fixtureDefinitions);
         addBody(_loc3_);
      }
      
      override public function step(param1:Number) : void
      {
         super.step(param1);
         ++this._frmcnt;
         if(this._frmcnt > this._minLifeSpan)
         {
            this._frmcnt = 0;
            if(this.isSleeping() || this.isResting() || this.isFalling())
            {
               this.mergeWithTerrain();
            }
         }
      }
      
      private function mergeWithTerrain() : void
      {
         var _loc1_:Boolean = this._terrain.mergeFixtures(this.getMergingFixtures());
         if(_loc1_)
         {
            _world.destroyActor(this);
         }
      }
      
      private function createFixtures(param1:b2Body, param2:Vector.<b2FixtureDef>) : void
      {
         var _loc5_:b2FixtureDef = null;
         var _loc3_:uint = param2.length;
         var _loc4_:int = 0;
         while(_loc4_ < _loc3_)
         {
            _loc5_ = param2[_loc4_];
            _loc5_.filter.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.DEBRIS;
            _loc5_.filter.categoryBits = CategoryBits.DEBRIS;
            param1.CreateFixture(_loc5_);
            _loc4_++;
         }
      }
      
      private function isSleeping() : Boolean
      {
         var _loc4_:b2Body = null;
         var _loc1_:Boolean = true;
         var _loc2_:uint = _bodies.length;
         var _loc3_:int = 0;
         while(_loc3_ < _loc2_)
         {
            _loc4_ = _bodies[_loc3_];
            if(_loc4_.IsAwake())
            {
               _loc1_ = false;
            }
            _loc3_++;
         }
         return _loc1_;
      }
      
      private function isResting() : Boolean
      {
         var _loc3_:b2Body = null;
         var _loc4_:b2ContactEdge = null;
         var _loc5_:Number = NaN;
         var _loc1_:Boolean = false;
         var _loc2_:Point = this.position;
         if(this._prevPosition)
         {
            if(linearVelocity.length < this._speedThreshold)
            {
               _loc3_ = _bodies[0];
               _loc4_ = _loc3_.GetContactList();
               while(_loc4_)
               {
                  if(_loc4_.other.GetUserData() is TerrainActor)
                  {
                     _loc5_ = this._terrain.surface.getElevationAt(position.x - this._terrain.position.x) + this._terrain.position.y;
                     _loc1_ = position.y > _loc5_ - 3;
                     break;
                  }
                  _loc4_ = _loc4_.next;
               }
            }
         }
         this._prevPosition = _loc2_.clone();
         return _loc1_;
      }
      
      private function isFalling() : Boolean
      {
         var _loc1_:Number = this._terrain.surface.getElevationAt(position.x - this._terrain.position.x) + this._terrain.position.y;
         return _loc1_ < position.y - 2;
      }
      
      public function getMergingFixtures() : Vector.<b2Fixture>
      {
         var _loc2_:b2Body = null;
         var _loc3_:b2Fixture = null;
         var _loc1_:Vector.<b2Fixture> = new Vector.<b2Fixture>();
         var _loc4_:uint = _bodies.length;
         var _loc5_:int = 0;
         while(_loc5_ < _loc4_)
         {
            _loc2_ = _bodies[_loc5_];
            _loc3_ = _loc2_.GetFixtureList();
            while(_loc3_)
            {
               _loc1_.push(_loc3_);
               _loc3_ = _loc3_.GetNext();
            }
            _loc5_++;
         }
         return _loc1_;
      }
      
      override public function toString() : String
      {
         return "Debris." + this._id;
      }
      
      public function get terrain() : TerrainActor
      {
         return this._terrain;
      }
      
      public function preventTerrainTunneling(param1:Number) : void
      {
         this.mergeWithTerrain();
      }
   }
}

