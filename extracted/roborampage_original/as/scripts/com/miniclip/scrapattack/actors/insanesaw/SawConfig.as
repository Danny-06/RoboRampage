package com.miniclip.scrapattack.actors.insanesaw
{
   public class SawConfig
   {
      
      public var sawDamage:Number = 1;
      
      public var followingThreshold:Number = 8;
      
      public var chargingThreshold:Number = 4;
      
      public var aggressiveness:int;
      
      public function SawConfig(param1:int)
      {
         super();
         this.aggressiveness = param1;
         this.followingThreshold *= 1 + Math.random() * 0.2 - 0.1;
         this.chargingThreshold *= 1 + Math.random() * 0.2 - 0.1;
         this.followingThreshold += param1;
         this.chargingThreshold += param1;
      }
   }
}

