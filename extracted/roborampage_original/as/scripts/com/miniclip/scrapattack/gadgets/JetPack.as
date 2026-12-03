package com.miniclip.scrapattack.gadgets
{
   import com.miniclip.box2dgame.gadgets.Gadget;
   import com.miniclip.scrapattack.actors.LandRobot;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import flash.geom.Point;
   
   public class JetPack implements Gadget
   {
      
      private var _owner:LandRobot;
      
      private var _fuelConsumption:Number;
      
      private var _fuelRegeneration:Number;
      
      private var _fuelMax:Number;
      
      private var _fuel:Number;
      
      private var _impulse:Number;
      
      private var _activated:Boolean = false;
      
      public function JetPack(param1:Number, param2:Number, param3:Number, param4:Number, param5:Number)
      {
         super();
         this._impulse = param1;
         this._fuel = param2;
         this._fuelMax = param3;
         this._fuelConsumption = param4;
         this._fuelRegeneration = param5;
      }
      
      public function attachTo(param1:LandRobot) : void
      {
         this._owner = param1;
      }
      
      public function step(param1:Number) : void
      {
         if(!this._owner)
         {
            return;
         }
         if(this._activated)
         {
            if(this._fuel > 0)
            {
               this._owner.applyImpulse(new Point(0,-this._impulse),this._owner.position);
               if(this._owner.linearVelocity.y < -5)
               {
                  this._owner.setLinearVelocity(new Point(this._owner.linearVelocity.x,-5));
               }
               this._fuel = Math.max(this._fuel - this._fuelConsumption,0);
            }
            else
            {
               this._owner.world.requestSoundEffectStop(ScrapAttackAudio.JET_PACK_01);
            }
         }
         else
         {
            this._fuel = Math.min(this._fuel + this._fuelRegeneration,this._fuelMax);
            if(this._owner.onGround)
            {
               this._fuel = this._fuelMax;
            }
         }
      }
      
      public function activate(param1:Boolean = false) : void
      {
         if(param1 != this._activated)
         {
            if(param1)
            {
               this._owner.world.requestSoundEffect(ScrapAttackAudio.JET_PACK_01);
            }
            else
            {
               this._owner.world.requestSoundEffectStop(ScrapAttackAudio.JET_PACK_01);
            }
         }
         this._activated = param1;
      }
      
      public function topUp() : void
      {
         this._fuel = this._fuelMax;
      }
      
      public function get activated() : Boolean
      {
         return this._activated;
      }
      
      public function get burning() : Boolean
      {
         return this._activated && this._fuel > 0;
      }
      
      public function get fuelMax() : Number
      {
         return this._fuelMax;
      }
      
      public function get fuel() : Number
      {
         return this._fuel;
      }
   }
}

