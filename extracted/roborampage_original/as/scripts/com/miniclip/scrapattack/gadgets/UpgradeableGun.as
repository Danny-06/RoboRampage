package com.miniclip.scrapattack.gadgets
{
   import com.miniclip.box2dgame.actors.CharacterActor;
   import flash.display.MovieClip;
   
   public class UpgradeableGun extends Gun
   {
      
      protected var _upgradeLevel:uint = 0;
      
      protected var _ammunitionByLevel:Vector.<Number>;
      
      protected var _maxAmmunitionByLevel:Vector.<Number>;
      
      protected var _maxAmmo:Number = 0;
      
      public function UpgradeableGun(param1:CharacterActor, param2:MovieClip = null)
      {
         super(param1,param2);
         this._ammunitionByLevel = new Vector.<Number>();
         this._ammunitionByLevel[0] = -1;
         this._ammunitionByLevel[1] = -1;
         this._ammunitionByLevel[2] = 0;
         this._ammunitionByLevel[3] = 0;
         this._ammunitionByLevel[4] = 0;
         this._maxAmmunitionByLevel = new Vector.<Number>();
         this._maxAmmunitionByLevel[0] = -1;
         this._maxAmmunitionByLevel[1] = -1;
         this._maxAmmunitionByLevel[2] = 0;
         this._maxAmmunitionByLevel[3] = 0;
         this._maxAmmunitionByLevel[4] = 0;
      }
      
      public function upgradeToLevel(param1:int) : Boolean
      {
         if(param1 >= this._ammunitionByLevel.length)
         {
            param1 = this._ammunitionByLevel.length - 1;
         }
         if(this._upgradeLevel <= param1)
         {
            this._upgradeLevel = param1;
            return true;
         }
         return false;
      }
      
      protected function upgradeGunSettingsCurrLevel() : void
      {
      }
      
      override protected function decreaseAmmo() : void
      {
         if(this._ammunitionByLevel[this._upgradeLevel] != -1)
         {
            if(--this._ammunitionByLevel[this._upgradeLevel] == 0)
            {
               this.downgradeToNextLevelWithAmmo();
            }
         }
      }
      
      protected function downgradeToNextLevelWithAmmo() : void
      {
         while(this._ammunitionByLevel[this._upgradeLevel] == 0 && this._upgradeLevel > 1)
         {
            this.downgradeLevel();
         }
         this.upgradeGunSettingsCurrLevel();
      }
      
      private function downgradeLevel() : void
      {
         if(this._upgradeLevel > 1)
         {
            --this._upgradeLevel;
         }
      }
      
      public function getAmmo(param1:int) : int
      {
         return this._ammunitionByLevel[param1];
      }
      
      public function getMaxAmmo(param1:int) : int
      {
         return this._maxAmmunitionByLevel[param1];
      }
      
      public function get upgradeLevel() : uint
      {
         return this._upgradeLevel;
      }
      
      override public function get ammunition() : Number
      {
         return this._ammunitionByLevel[this.upgradeLevel];
      }
      
      public function get maxAmmo() : Number
      {
         return this._maxAmmo;
      }
   }
}

