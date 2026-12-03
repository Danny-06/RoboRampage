package com.miniclip.scrapattack.particles
{
   import com.miniclip.scrapattack.particles.core.Emitter;
   import com.miniclip.scrapattack.particles.core.IParticle;
   import com.miniclip.scrapattack.particles.core.ParticleController;
   import com.miniclip.scrapattack.particles.core.ParticleModel;
   import flash.display.DisplayObjectContainer;
   import flash.geom.Rectangle;
   
   public class SparkEmitter extends Emitter
   {
      
      public function SparkEmitter(param1:DisplayObjectContainer)
      {
         super(param1);
         _interval = 30;
         _particlesPerPulse = 1;
         _spawnArea = new Rectangle(-1,-1,2,2);
      }
      
      override protected function createModel() : ParticleModel
      {
         var _loc1_:ParticleModel = new ParticleModel();
         _loc1_.position.x = x + _spawnArea.x + Math.random() * _spawnArea.width;
         _loc1_.position.y = y + _spawnArea.y + Math.random() * _spawnArea.height;
         _loc1_.velocity.x = Math.random() * 10 - 5;
         _loc1_.velocity.y = -(Math.random() * 8 * _strength);
         _loc1_.velocity.x += _velocity.x * 4;
         _loc1_.velocity.y += _velocity.y * 4;
         _loc1_.gravity.y = 0.5;
         _loc1_.rotation = Math.random() * 360;
         _loc1_.deltaRotation = 8 - Math.random() * 16;
         _loc1_.alpha = 0.5 + Math.random() * 0.5;
         _loc1_.startLife = 20;
         return _loc1_;
      }
      
      override protected function createController() : ParticleController
      {
         return new SparkController();
      }
      
      override protected function createView() : IParticle
      {
         return new Spark();
      }
   }
}

