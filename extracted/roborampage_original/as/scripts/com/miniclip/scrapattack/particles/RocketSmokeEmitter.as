package com.miniclip.scrapattack.particles
{
   import com.miniclip.scrapattack.particles.core.Emitter;
   import com.miniclip.scrapattack.particles.core.IParticle;
   import com.miniclip.scrapattack.particles.core.MovieClipParticle;
   import com.miniclip.scrapattack.particles.core.ParticleController;
   import com.miniclip.scrapattack.particles.core.ParticleModel;
   import com.miniclip.scrapattack.utils.ClassUtil;
   import flash.display.DisplayObjectContainer;
   import flash.display.MovieClip;
   
   public class RocketSmokeEmitter extends Emitter
   {
      
      public function RocketSmokeEmitter(param1:DisplayObjectContainer)
      {
         super(param1);
         _interval = 100;
      }
      
      override protected function createController() : ParticleController
      {
         return new SmokePuffController();
      }
      
      override protected function createModel() : ParticleModel
      {
         var _loc1_:ParticleModel = new ParticleModel();
         _loc1_.velocity.x = Math.random() - 0.5;
         _loc1_.velocity.y = Math.random() - 0.5;
         _loc1_.position.x = x;
         _loc1_.position.y = y;
         _loc1_.alpha = 0.2;
         _loc1_.deltaAlpha = 0.05;
         _loc1_.startLife = 40;
         return _loc1_;
      }
      
      override protected function createView() : IParticle
      {
         return new MovieClipParticle(ClassUtil.getInstance("assets.SmokePuff66") as MovieClip);
      }
   }
}

