package com.miniclip.scrapattack.rendering.spritecontrollers.bossweapon
{
   import com.miniclip.scrapattack.actors.bosses.states.BossState;
   import flash.display.Sprite;
   
   public class BossWeaponCtrl
   {
      
      private var _bossState:BossState;
      
      private var _poseSp:Sprite;
      
      public function BossWeaponCtrl(param1:Sprite, param2:BossState)
      {
         super();
         this._poseSp = param1;
         this._bossState = param2;
      }
      
      public function update() : void
      {
      }
   }
}

