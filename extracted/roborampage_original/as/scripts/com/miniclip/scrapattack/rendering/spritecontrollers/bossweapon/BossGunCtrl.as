package com.miniclip.scrapattack.rendering.spritecontrollers.bossweapon
{
   import com.miniclip.scrapattack.actors.bosses.states.BossState;
   import com.miniclip.scrapattack.actors.bosses.states.GunAttackState;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.utils.getDefinitionByName;
   
   public class BossGunCtrl extends BossWeaponCtrl
   {
      
      private var _gunState:GunAttackState;
      
      private var _gunLeft:Sprite;
      
      private var _gunLeftNozzle:MovieClip;
      
      private var _gunRight:Sprite;
      
      private var _gunRightNozzle:MovieClip;
      
      public function BossGunCtrl(param1:Sprite, param2:BossState)
      {
         super(param1,param2);
         this._gunState = param2 as GunAttackState;
         this._gunLeft = param1.getChildByName("leftgun") as Sprite;
         this._gunRight = param1.getChildByName("rightgun") as Sprite;
         var _loc3_:Object = getDefinitionByName("assets.BossFireNozzle");
         this._gunLeftNozzle = new _loc3_();
         this._gunLeftNozzle.x = this._gunLeft.width * 0.95;
         this._gunLeft.addChild(this._gunLeftNozzle);
         this._gunRightNozzle = new _loc3_();
         this._gunRightNozzle.x = this._gunRight.width * 0.95;
         this._gunRight.addChild(this._gunRightNozzle);
      }
      
      override public function update() : void
      {
         this._gunLeft.rotation = this._gunState.leftGun.angle * 180 / Math.PI;
         this._gunRight.rotation = this._gunState.rightGun.angle * 180 / Math.PI;
         if(this._gunState.leftGun.ready)
         {
            this._gunLeftNozzle.gotoAndPlay(0);
            this._gunRightNozzle.gotoAndPlay(0);
         }
         super.update();
      }
   }
}

