package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.rendering.Renderer;
   import com.miniclip.scrapattack.gadgets.Rocket;
   import com.miniclip.scrapattack.particles.RocketSmokeEmitter;
   import com.miniclip.scrapattack.rendering.ScrapAttackRenderer;
   import flash.display.DisplayObjectContainer;
   import flash.display.Sprite;
   import flash.geom.Point;
   
   public class RocketSpCtrl extends ProjectileSpCtrl
   {
      
      private var _rocketSmokeEmitter:RocketSmokeEmitter;
      
      public function RocketSpCtrl(param1:Renderer, param2:DisplayObjectContainer, param3:Number, param4:Actor = null, param5:Sprite = null)
      {
         super(param1,param2,param3,param4,param5);
      }
      
      override protected function setChachingProperties() : void
      {
         _useBitmapCache = false;
      }
      
      override public function update() : void
      {
         super.update();
         var _loc1_:Rocket = actor as Rocket;
         var _loc2_:Point = _loc1_.linearVelocity.clone();
         _loc2_.normalize(1);
         this._rocketSmokeEmitter.x = dspObj.x - _loc2_.x * 25;
         this._rocketSmokeEmitter.y = dspObj.y - _loc2_.y * 25;
      }
      
      override protected function removeFromRenderer() : void
      {
         super.removeFromRenderer();
         (renderer as ScrapAttackRenderer).effectsManager.emitterManager.removeEmitter(this._rocketSmokeEmitter);
      }
      
      override protected function addToRenderer() : void
      {
         this._rocketSmokeEmitter = new RocketSmokeEmitter(_container);
         (renderer as ScrapAttackRenderer).effectsManager.emitterManager.addEmitter(this._rocketSmokeEmitter);
         super.addToRenderer();
      }
   }
}

