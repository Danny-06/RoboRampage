package com.miniclip.scrapattack.particles.core
{
   import flash.display.DisplayObject;
   import flash.display.MovieClip;
   
   public class MovieClipParticle implements IParticle
   {
      
      private var _movieClip:MovieClip;
      
      public function MovieClipParticle(param1:MovieClip)
      {
         super();
         this._movieClip = param1;
         this._movieClip.stop();
      }
      
      public function update(param1:ParticleModel) : void
      {
         this._movieClip.x = param1.position.x;
         this._movieClip.y = param1.position.y;
         this._movieClip.gotoAndStop(Math.round((param1.startLife - param1.life) / param1.startLife * this._movieClip.framesLoaded));
         this._movieClip.alpha = param1.alpha;
         this._movieClip.scaleX = this._movieClip.scaleY = param1.scale;
      }
      
      public function getDisplayObject() : DisplayObject
      {
         return this._movieClip;
      }
      
      public function clone() : IParticle
      {
         return new MovieClipParticle(this._movieClip);
      }
   }
}

