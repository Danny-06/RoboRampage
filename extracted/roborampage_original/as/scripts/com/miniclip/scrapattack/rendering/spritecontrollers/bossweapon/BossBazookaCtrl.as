package com.miniclip.scrapattack.rendering.spritecontrollers.bossweapon
{
   import com.miniclip.scrapattack.actors.bosses.states.BazookaAttackState;
   import com.miniclip.scrapattack.actors.bosses.states.BossState;
   import flash.display.Sprite;
   
   public class BossBazookaCtrl extends BossWeaponCtrl
   {
      
      private var _bazookaState:BazookaAttackState;
      
      private var _bazookaSprite:Sprite;
      
      public function BossBazookaCtrl(param1:Sprite, param2:BossState)
      {
         super(param1,param2);
         this._bazookaState = param2 as BazookaAttackState;
         this._bazookaSprite = param1.getChildByName("launcher") as Sprite;
      }
      
      override public function update() : void
      {
         this._bazookaSprite.rotation = -90 + this._bazookaState.gun.angle * 180 / Math.PI;
         super.update();
      }
   }
}

