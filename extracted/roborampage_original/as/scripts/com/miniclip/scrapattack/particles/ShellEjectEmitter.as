package com.miniclip.scrapattack.particles
{
   import com.miniclip.scrapattack.particles.core.Emitter;
   import com.miniclip.scrapattack.particles.core.IParticle;
   import com.miniclip.scrapattack.particles.core.ParticleModel;
   import com.miniclip.scrapattack.particles.core.TestBitmap;
   import flash.display.DisplayObjectContainer;
   import flash.geom.Rectangle;
   
   public class ShellEjectEmitter extends Emitter
   {
      
      public function ShellEjectEmitter(param1:DisplayObjectContainer)
      {
         super(param1);
         _interval = 100;
         _spawnArea = new Rectangle(-2,-2,4,4);
      }
      
      override protected function createModel() : ParticleModel
      {
         var _loc1_:ParticleModel = new ParticleModel();
         _loc1_.position.x = x + _spawnArea.x + Math.random() * _spawnArea.width;
         _loc1_.position.y = y + _spawnArea.y + Math.random() * _spawnArea.height;
         _loc1_.velocity.x = _velocity.x * Math.random();
         _loc1_.velocity.y = -2;
         _loc1_.gravity.y = 0.5;
         _loc1_.scale = 1;
         _loc1_.alpha = 0.5 + Math.random() * 0.5;
         _loc1_.startLife = 15 + Math.random() * 5;
         return _loc1_;
      }
      
      override protected function createView() : IParticle
      {
         return new TestBitmap();
      }
   }
}

