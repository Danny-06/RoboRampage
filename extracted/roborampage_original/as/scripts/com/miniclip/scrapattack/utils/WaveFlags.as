package com.miniclip.scrapattack.utils
{
   public class WaveFlags
   {
      
      public static const WEAPONS_BITS_MINIGUN:uint = 1;
      
      public static const WEAPONS_BITS_BAZOOKA:uint = 2;
      
      public static const WEAPONS_BITS_FLAMETHROWER:uint = 4;
      
      public static const WEAPONS_BITS_TAZER:uint = 8;
      
      public static const WEAPONS_BITS_ALL:uint = 15;
      
      public static const ENEMY_BITS_INSANE_SAW:uint = 1;
      
      public static const ENEMY_BITS_BLIMP:uint = 2;
      
      public static const ENEMY_BITS_CRAZY_GUN:uint = 4;
      
      public static const ENEMY_BITS_DRONE_BOPPER_INSANE_SAW:uint = 8;
      
      public static const ENEMY_BITS_DRONE_BOPPER_CRAZY_GUN:uint = 16;
      
      public static const ENEMY_BITS_JUNK_ENEMY:uint = 32;
      
      public static const ENEMY_BITS_ALL:uint = 63;
      
      public var enemyBits:uint;
      
      public var enemyLevels:Vector.<uint>;
      
      public var weaponsBits:uint;
      
      public var healthPack:Boolean;
      
      public function WaveFlags(param1:uint = 63, param2:Vector.<uint> = null, param3:uint = 15, param4:Boolean = false)
      {
         super();
         this.enemyBits = param1;
         if(param2)
         {
            this.enemyLevels = param2;
         }
         else
         {
            this.enemyLevels = this.getDefaultEnemyLevels();
         }
         this.weaponsBits = param3;
         this.healthPack = param4;
      }
      
      private function getDefaultEnemyLevels() : Vector.<uint>
      {
         var _loc1_:Vector.<uint> = new Vector.<uint>();
         _loc1_.push(5);
         _loc1_.push(5);
         _loc1_.push(5);
         _loc1_.push(5);
         _loc1_.push(5);
         return _loc1_;
      }
   }
}

