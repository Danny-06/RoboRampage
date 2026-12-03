package com.miniclip.scrapattack.actors
{
   import Box2D.Dynamics.b2FilterData;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.CharacterActor;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.types.ContactNotification;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import com.miniclip.terraingame.actors.TerrainActor;
   import com.miniclip.terraingame.actors.TerrainAwareActor;
   import flash.geom.Point;
   
   public class BaseRobot extends CharacterActor implements TerrainAwareActor, Robot
   {
      
      private var _terrain:TerrainActor;
      
      private var _orientation:int;
      
      private var _exploded:Boolean = false;
      
      private var _markForExplosion:Boolean;
      
      protected var _hit:Boolean = false;
      
      public function BaseRobot(param1:World, param2:b2FilterData = null, param3:String = null)
      {
         super(param1,param2,param3);
         centerOffset = new Point(0,-1.3);
      }
      
      override public function step(param1:Number) : void
      {
         super.step(param1);
         if(this._markForExplosion)
         {
            this.onExplosion();
            this._markForExplosion = false;
         }
         this._hit = false;
      }
      
      public function getPose() : String
      {
         return "";
      }
      
      override protected function onCollision(param1:ContactNotification) : void
      {
         var _loc2_:Projectile = null;
         if(param1.actorB is Projectile)
         {
            _loc2_ = Projectile(param1.actorB);
            _loc2_.giveDamage(this);
            _world.requestSoundEffect(ScrapAttackAudio.ENEMY_HURT);
         }
         super.onCollision(param1);
      }
      
      override protected function checkHealth() : void
      {
         if(this.health <= 0)
         {
            this.explode();
         }
      }
      
      private function explode() : Boolean
      {
         if(this._exploded)
         {
            return false;
         }
         this._exploded = true;
         this._markForExplosion = true;
         return true;
      }
      
      protected function onExplosion() : void
      {
         _world.destroyActor(this);
      }
      
      public function preventTerrainTunneling(param1:Number) : void
      {
         var _loc2_:Number = this._terrain.position.y + this._terrain.surface.getElevationAt(this.position.x);
         this.setPosition(new Point(position.x,_loc2_));
      }
      
      public function get terrain() : TerrainActor
      {
         return this._terrain;
      }
      
      public function set terrain(param1:TerrainActor) : void
      {
         this._terrain = param1;
      }
      
      public function get orientation() : int
      {
         return this._orientation;
      }
      
      public function set orientation(param1:int) : void
      {
         this._orientation = param1;
      }
      
      public function isHit() : Boolean
      {
         return this._hit;
      }
   }
}

