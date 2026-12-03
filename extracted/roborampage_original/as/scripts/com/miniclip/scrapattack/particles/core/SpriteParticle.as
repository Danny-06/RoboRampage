package com.miniclip.scrapattack.particles.core
{
   import flash.display.DisplayObject;
   import flash.display.Sprite;
   
   public class SpriteParticle extends Sprite implements IParticle
   {
      
      public function SpriteParticle()
      {
         super();
      }
      
      public function update(param1:ParticleModel) : void
      {
         x = param1.position.x;
         y = param1.position.y;
         alpha = param1.alpha;
         scaleX = scaleY = param1.scale;
         rotation = param1.rotation;
      }
      
      public function getDisplayObject() : DisplayObject
      {
         return this;
      }
      
      public function clone() : IParticle
      {
         return new SpriteParticle();
      }
   }
}

