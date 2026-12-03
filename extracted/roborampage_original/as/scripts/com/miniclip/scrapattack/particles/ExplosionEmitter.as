package com.miniclip.scrapattack.particles
{
   import com.miniclip.scrapattack.particles.core.BitmapParticle;
   import com.miniclip.scrapattack.particles.core.Emitter;
   import com.miniclip.scrapattack.particles.core.IParticle;
   import com.miniclip.scrapattack.particles.core.ParticleModel;
   import com.miniclip.scrapattack.utils.ClassUtil;
   import flash.display.BitmapData;
   import flash.display.DisplayObjectContainer;
   import flash.geom.Rectangle;
   
   public class ExplosionEmitter extends Emitter
   {
      
      private static var views:Vector.<BitmapData> = new Vector.<BitmapData>();
      
      views[0] = ClassUtil.getInstance("assets.Shrapnel01") as BitmapData;
      views[1] = ClassUtil.getInstance("assets.Shrapnel02") as BitmapData;
      views[2] = ClassUtil.getInstance("assets.Shrapnel03") as BitmapData;
      views[3] = ClassUtil.getInstance("assets.Shrapnel04") as BitmapData;
      views[4] = ClassUtil.getInstance("assets.Shrapnel05") as BitmapData;
      views[5] = ClassUtil.getInstance("assets.Shrapnel06") as BitmapData;
      views[6] = ClassUtil.getInstance("assets.Shrapnel07") as BitmapData;
      views[7] = ClassUtil.getInstance("assets.Shrapnel08") as BitmapData;
      
      public function ExplosionEmitter(param1:DisplayObjectContainer)
      {
         super(param1);
         _interval = INTERVAL_ONCE;
         _particlesPerPulse = 3;
         _spawnArea = new Rectangle(-10,-10,20,20);
      }
      
      override protected function createModel() : ParticleModel
      {
         var _loc1_:ParticleModel = new ParticleModel();
         _loc1_.position.x = x + _spawnArea.x + Math.random() * _spawnArea.width;
         _loc1_.position.y = y + _spawnArea.y + Math.random() * _spawnArea.height;
         var _loc2_:Number = _strength * 16;
         _loc1_.velocity.x = Math.random() * _loc2_ - _loc2_ / 2;
         _loc1_.velocity.y = Math.random() * _loc2_ - _loc2_ / 2;
         _loc1_.gravity.y = 0.5;
         _loc1_.scale = 0.5 + Math.random() * 0.5;
         _loc1_.rotation = Math.random() * 360;
         _loc1_.deltaRotation = 8 - Math.random() * 16;
         _loc1_.startLife = 40 + Math.random() * 10;
         return _loc1_;
      }
      
      override protected function createView() : IParticle
      {
         var _loc1_:int = Math.random() * (views.length - 1);
         return new BitmapParticle(views[_loc1_]);
      }
   }
}

