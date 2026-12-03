package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.rendering.ActorSpriteCtrl;
   import com.miniclip.box2dgame.rendering.Renderer;
   import com.miniclip.gameutils.rendering.Rasterizer;
   import flash.display.Bitmap;
   import flash.display.DisplayObjectContainer;
   import flash.display.Sprite;
   
   public class DebrisSpriteCtrl extends ActorSpriteCtrl
   {
      
      public function DebrisSpriteCtrl(param1:Renderer, param2:DisplayObjectContainer, param3:Number, param4:Actor = null, param5:Sprite = null)
      {
         super(param1,param2,param3,param4,param5);
      }
      
      public function getBitmap() : Bitmap
      {
         var _loc1_:Rasterizer = new Rasterizer();
         return _loc1_.rasterize(dspObj,null,false,0);
      }
   }
}

