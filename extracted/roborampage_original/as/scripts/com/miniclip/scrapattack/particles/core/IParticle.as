package com.miniclip.scrapattack.particles.core
{
   import flash.display.DisplayObject;
   
   public interface IParticle
   {
      
      function update(param1:ParticleModel) : void;
      
      function getDisplayObject() : DisplayObject;
      
      function clone() : IParticle;
   }
}

