package com.miniclip.scrapattack.particles
{
   import com.miniclip.scrapattack.particles.core.Emitter;
   import com.miniclip.scrapattack.particles.core.IParticle;
   import com.miniclip.scrapattack.particles.core.ParticleModel;
   import flash.display.DisplayObjectContainer;
   import flash.geom.Rectangle;
   
   public class RicochetEmitter extends Emitter
   {
      
      public function RicochetEmitter(param1:DisplayObjectContainer)
      {
         super(param1);
         _interval = INTERVAL_ONCE;
         _particlesPerPulse = 2;
         _spawnArea = new Rectangle(-1,-1,2,2);
      }
      
      override protected function createModel() : ParticleModel
      {
         var _loc1_:ParticleModel = new ParticleModel();
         _loc1_.position.x = x;
         _loc1_.position.y = y;
         _loc1_.velocity.x = Math.random() * 2 - 1;
         _loc1_.velocity.y = -(Math.random() * 6 * _strength);
         _loc1_.gravity.y = 0.5;
         _loc1_.scale = 0.5 + Math.random() * 0.5;
         _loc1_.rotation = Math.random() * 360;
         _loc1_.alpha = 0.5 + Math.random() * 0.5;
         _loc1_.startLife = 10 + Math.random() * 10;
         return _loc1_;
      }
      
      override protected function createView() : IParticle
      {
         return new Ricochet();
      }
   }
}

