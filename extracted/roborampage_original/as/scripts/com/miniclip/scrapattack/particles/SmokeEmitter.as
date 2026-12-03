package com.miniclip.scrapattack.particles
{
   import com.miniclip.scrapattack.particles.core.Emitter;
   import com.miniclip.scrapattack.particles.core.IParticle;
   import com.miniclip.scrapattack.particles.core.MovieClipParticle;
   import com.miniclip.scrapattack.particles.core.ParticleController;
   import com.miniclip.scrapattack.particles.core.ParticleModel;
   import com.miniclip.scrapattack.utils.ClassUtil;
   import flash.display.BitmapData;
   import flash.display.DisplayObjectContainer;
   import flash.display.MovieClip;
   import flash.filters.ColorMatrixFilter;
   import flash.geom.Point;
   
   public class SmokeEmitter extends Emitter
   {
      
      private static var models:Array = new Array();
      
      private static var viewClasses:Array = ["assets.SmokePuff90","assets.SmokePuff66","assets.SmokePuff33","assets.SmokePuff"];
      
      private static var model1:ParticleModel = new ParticleModel();
      
      private static var model2:ParticleModel = new ParticleModel();
      
      private static var model3:ParticleModel = new ParticleModel();
      
      private static var model4:ParticleModel = new ParticleModel();
      
      model1.scale = 0.5;
      model1.deltaScale = 0.002;
      model1.alpha = 0.2;
      model1.deltaAlpha = 0.04;
      model1.startLife = 25;
      model1.velocity.y = -0.5;
      model2.scale = 0.6;
      model2.deltaScale = 0.003;
      model2.alpha = 0.2;
      model2.deltaAlpha = 0.04;
      model2.startLife = 33;
      model2.velocity.y = -0.8;
      model3.scale = 0.7;
      model3.deltaScale = 0.004;
      model3.alpha = 0.2;
      model3.deltaAlpha = 0.04;
      model3.startLife = 36;
      model3.velocity.y = -1.2;
      model4.scale = 0.8;
      model4.deltaScale = 0.005;
      model4.alpha = 0.2;
      model4.deltaAlpha = 0.04;
      model4.startLife = 40;
      model4.velocity.y = -1.5;
      models.push(model1);
      models.push(model2);
      models.push(model3);
      models.push(model4);
      
      private var _scale:Number = 1;
      
      public function SmokeEmitter(param1:DisplayObjectContainer)
      {
         super(param1);
         _interval = 100;
      }
      
      private static function darken(param1:BitmapData, param2:Number) : void
      {
         param1.applyFilter(param1,param1.rect,new Point(),new ColorMatrixFilter([param2,0,0,0,0,0,param2,0,0,0,0,0,param2,0,0,0,0,0,1,0]));
      }
      
      public function setScale(param1:Number) : void
      {
         this._scale = param1;
      }
      
      override public function setStrength(param1:Number) : void
      {
         param1 = param1 > 1 ? 1 : (param1 < 0 ? 0 : param1);
         _interval = 140 - 40 * _strength;
         super.setStrength(param1);
      }
      
      override protected function createController() : ParticleController
      {
         return new SmokePuffController();
      }
      
      override protected function createModel() : ParticleModel
      {
         var _loc1_:int = Math.round(_strength * (models.length - 1));
         var _loc2_:ParticleModel = models[_loc1_].clone();
         _loc2_.scale = this._scale;
         _loc2_.velocity.x = Math.random() * 1 - 0.5;
         _loc2_.velocity.y += -(Math.random() * _strength);
         _loc2_.position.x = x + Math.random() * 4 - 2;
         _loc2_.position.y = y + Math.random() * 4 - 2;
         return _loc2_;
      }
      
      override protected function createView() : IParticle
      {
         var _loc1_:int = Math.round(_strength * (viewClasses.length - 1));
         return new MovieClipParticle(ClassUtil.getInstance(viewClasses[_loc1_]) as MovieClip);
      }
   }
}

