package com.miniclip.scrapattack.actors
{
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2Fixture;
   import com.miniclip.box2dgame.actors.BallActor;
   import com.miniclip.box2dgame.types.ContactNotification;
   import com.miniclip.box2dgame.types.Material;
   import com.miniclip.scrapattack.actors.robome.RoboMe;
   import com.miniclip.scrapattack.bonus.BonusCommand;
   import com.miniclip.scrapattack.utils.CategoryBits;
   import com.miniclip.terraingame.actors.TerrainActor;
   import flash.geom.Point;
   
   public class BonusActor extends BallActor
   {
      
      private var _elapsed:Number = 0;
      
      private var _lifeSpan:Number = 0;
      
      private var _radius:Number = 0;
      
      private var _terrain:TerrainActor;
      
      private var _command:BonusCommand;
      
      private var _altitude:Number;
      
      public function BonusActor(param1:TerrainActor, param2:BonusCommand, param3:Point, param4:Number = 1, param5:Number = -1, param6:String = "", param7:Number = -1)
      {
         this._command = param2;
         this._terrain = param1;
         this._radius = param4;
         this._lifeSpan = param7;
         this._altitude = param5;
         var _loc8_:Material = new Material(0,0,0);
         super(param1.world,param3,param4,_loc8_);
         this.symbolID = param6;
         _health = -1;
      }
      
      override public function step(param1:Number) : void
      {
         super.step(param1);
         var _loc2_:Number = this._terrain.surface.getElevationAt(position.x);
         var _loc3_:Number = position.y - this._altitude - _loc2_;
         if(Math.abs(_loc3_) > 0.1)
         {
            this.setLinearVelocity(new Point(0,-_loc3_ / 1));
         }
         if(this._elapsed >= this._lifeSpan && this._lifeSpan != -1)
         {
            _world.destroyActor(this);
         }
         this._elapsed += param1;
      }
      
      override protected function onCollision(param1:ContactNotification) : void
      {
         if(param1.actorB is RoboMe && active)
         {
            this._command.execute();
            _world.destroyActor(this);
            active = false;
         }
      }
      
      override protected function createBodies(param1:b2FilterData) : void
      {
         super.createBodies(param1);
         _bodies[0].SetType(b2Body.b2_kinematicBody);
         var _loc2_:b2Fixture = _bodies[0].GetFixtureList();
         param1 = _loc2_.GetFilterData();
         param1.maskBits = CategoryBits.HERO;
         _loc2_.SetFilterData(param1);
         _loc2_.SetSensor(true);
      }
      
      public function get radius() : Number
      {
         return this._radius;
      }
      
      public function get elapsed() : Number
      {
         return this._elapsed;
      }
      
      public function get lifeSpan() : Number
      {
         return this._lifeSpan;
      }
   }
}

