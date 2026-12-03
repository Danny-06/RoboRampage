package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.rendering.Renderer;
   import flash.display.BlendMode;
   import flash.display.DisplayObjectContainer;
   import flash.display.Sprite;
   
   public class FlamethrowerBulletSpCtrl extends ProjectileSpCtrl
   {
      
      public function FlamethrowerBulletSpCtrl(param1:Renderer, param2:DisplayObjectContainer, param3:Number, param4:Actor = null, param5:Sprite = null)
      {
         super(param1,param2,param3,param4,param5);
         dspObj.blendMode = BlendMode.ADD;
      }
      
      override public function update() : void
      {
         super.update();
      }
   }
}

