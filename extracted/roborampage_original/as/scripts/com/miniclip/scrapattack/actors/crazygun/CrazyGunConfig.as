package com.miniclip.scrapattack.actors.crazygun
{
   public class CrazyGunConfig
   {
      
      public var criticalDistance:Number = 4;
      
      public var retreatDistance:Number = 6;
      
      public var shootingDistance:Number = 8;
      
      public var granadeDistance:Number = 9;
      
      public var aggressiveness:int;
      
      public function CrazyGunConfig(param1:int)
      {
         super();
         var _loc2_:Number = 0.1;
         this.criticalDistance *= 1 + Math.random() * _loc2_ - _loc2_ / 2;
         this.retreatDistance *= 1 + Math.random() * _loc2_ - _loc2_ / 2;
         this.shootingDistance *= 1 + Math.random() * _loc2_ - _loc2_ / 2;
         this.granadeDistance *= 1 + Math.random() * _loc2_ - _loc2_ / 2;
         this.aggressiveness = param1;
      }
   }
}

