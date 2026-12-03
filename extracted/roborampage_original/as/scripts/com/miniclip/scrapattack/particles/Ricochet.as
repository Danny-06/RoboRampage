package com.miniclip.scrapattack.particles
{
   import com.miniclip.scrapattack.particles.core.BitmapParticle;
   import flash.display.BitmapData;
   import flash.display.Sprite;
   
   public class Ricochet extends BitmapParticle
   {
      
      private static const colours:Array = [16760576,16773632,5592405,2236962];
      
      public function Ricochet()
      {
         super();
         var _loc1_:Sprite = new Sprite();
         _loc1_.graphics.beginFill(colours[Math.floor(Math.random() * colours.length)]);
         _loc1_.graphics.drawRect(0,0,4,4);
         _loc1_.graphics.endFill();
         var _loc2_:BitmapData = new BitmapData(_loc1_.width + 2,_loc1_.height + 2,true,0);
         _loc2_.draw(_loc1_);
         bitmapData = _loc2_;
      }
   }
}

