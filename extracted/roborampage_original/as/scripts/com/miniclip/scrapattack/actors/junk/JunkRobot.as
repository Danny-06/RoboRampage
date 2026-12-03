package com.miniclip.scrapattack.actors.junk
{
   import Box2D.Dynamics.b2FilterData;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.events.SoundMessage;
   import com.miniclip.box2dgame.types.ContactNotification;
   import com.miniclip.scrapattack.actors.BaseRobot;
   import com.miniclip.scrapattack.actors.Explosion;
   import com.miniclip.scrapattack.actors.robome.RoboMe;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import com.miniclip.terraingame.actors.TerrainActor;
   import com.miniclip.terraingame.actors.TerrainAwareActor;
   
   public class JunkRobot extends BaseRobot implements TerrainAwareActor
   {
      
      private var _builder:JunkBuilder;
      
      private var _type:JunkType;
      
      private var _dead:Boolean = false;
      
      public function JunkRobot(param1:TerrainActor, param2:JunkBuilder, param3:String)
      {
         this._builder = param2;
         this._type = this._builder.getType(param3);
         super(param1.world,null,param3);
         this.terrain = param1;
      }
      
      override protected function createBodies(param1:b2FilterData) : void
      {
         addBody(this._builder.getBody(this._type.body));
      }
      
      private function spawnDebris() : void
      {
         var _loc1_:Vector.<Actor> = this._builder.getDebris(this,this._type.debris);
         var _loc2_:uint = _loc1_.length;
         var _loc3_:int = 0;
         while(_loc3_ < _loc2_)
         {
            _world.addActor(_loc1_[_loc3_]);
            _loc3_++;
         }
      }
      
      override protected function onAddedToWorld() : void
      {
         _world.requestMessage(new SoundMessage(SoundMessage.SOUND,2,ScrapAttackAudio.VOICE_JUNK_DROP,-1,900));
      }
      
      override protected function onExplosion() : void
      {
         this._dead = true;
         var _loc1_:Explosion = new Explosion(_world,this.position.clone(),2,1,null);
         _loc1_.setLinearVelocity(this.linearVelocity.clone());
         _world.addActor(_loc1_);
         this.spawnDebris();
         super.onExplosion();
      }
      
      override protected function onCollision(param1:ContactNotification) : void
      {
         if(!this._dead && param1.actorB == this.terrain)
         {
            this.onExplosion();
         }
         else if(!this._dead && param1.actorB is RoboMe)
         {
            param1.actorB.takeDamage(100);
            this.onExplosion();
         }
         else
         {
            super.onCollision(param1);
         }
      }
      
      public function set health(param1:Number) : void
      {
         _health = param1;
      }
   }
}

