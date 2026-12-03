package com.miniclip.scrapattack.particles.core
{
   import flash.display.Bitmap;
   import flash.display.BitmapData;
   import flash.display.DisplayObject;
   
   public class BitmapParticle extends Bitmap implements IParticle
   {
      
      public function BitmapParticle(param1:BitmapData = null, param2:String = "auto", param3:Boolean = false)
      {
         super(param1,param2,param3);
      }
      
      public function update(param1:ParticleModel) : void
      {
         x = param1.position.x;
         y = param1.position.y;
         if(alpha != param1.alpha)
         {
            alpha = param1.alpha;
         }
         if(scaleX != param1.scale)
         {
            scaleX = scaleY = param1.scale;
         }
         if(rotation != param1.rotation)
         {
            rotation = param1.rotation;
         }
      }
      
      public function getDisplayObject() : DisplayObject
      {
         return this;
      }
      
      public function clone() : IParticle
      {
         return new BitmapParticle(bitmapData.clone(),pixelSnapping,smoothing);
      }
   }
}

