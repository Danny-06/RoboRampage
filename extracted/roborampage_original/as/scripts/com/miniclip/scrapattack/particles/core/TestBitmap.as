package com.miniclip.scrapattack.particles.core
{
   import flash.display.BitmapData;
   import flash.display.Sprite;
   
   public class TestBitmap extends BitmapParticle
   {
      
      public function TestBitmap(param1:BitmapData = null, param2:String = "auto", param3:Boolean = false)
      {
         super(param1,param2,param3);
         var _loc4_:Sprite = new Sprite();
         _loc4_.graphics.beginFill(16711680);
         _loc4_.graphics.drawRect(0,0,4,4);
         _loc4_.graphics.endFill();
         var _loc5_:BitmapData = new BitmapData(_loc4_.width,_loc4_.height,true,0);
         _loc5_.draw(_loc4_);
         param1 = _loc5_;
      }
   }
}

