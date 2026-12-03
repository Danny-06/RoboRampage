package com.miniclip.scrapattack.rendering.spritecontrollers.bossweapon
{
   import com.miniclip.scrapattack.actors.bosses.states.BossState;
   import com.miniclip.scrapattack.actors.bosses.states.FlameAttackState;
   import flash.display.Sprite;
   
   public class BossFlameCtrl extends BossWeaponCtrl
   {
      
      private var _flameState:FlameAttackState;
      
      private var _nozzleLeft:Sprite;
      
      private var _nozzleRight:Sprite;
      
      public function BossFlameCtrl(param1:Sprite, param2:BossState)
      {
         super(param1,param2);
         this._flameState = param2 as FlameAttackState;
         this._nozzleLeft = param1.getChildByName("nozzleLeft") as Sprite;
         this._nozzleRight = param1.getChildByName("nozzleRight") as Sprite;
      }
      
      override public function update() : void
      {
         this._nozzleLeft.rotation = this._flameState.gunLeft.angle * 180 / Math.PI;
         this._nozzleRight.rotation = this._flameState.gunRight.angle * 180 / Math.PI;
         super.update();
      }
   }
}

