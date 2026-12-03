package com.miniclip.scrapattack.rendering
{
   import com.miniclip.scrapattack.particles.core.EmitterManager;
   import com.miniclip.scrapattack.utils.Shaker;
   import flash.events.TimerEvent;
   import flash.utils.Timer;
   
   public class EffectsManager
   {
      
      private const EFFECTS_DISABLE_FPS:int = 40;
      
      private var _shaker:Shaker;
      
      private var _emitterManager:EmitterManager;
      
      private var _frameCount:uint = 0;
      
      private var _frameTimer:Timer;
      
      private var _latestTS:Number = new Date().getTime();
      
      private var _averageFPS:Number = 100;
      
      public function EffectsManager()
      {
         super();
         this._shaker = new Shaker();
         this._emitterManager = new EmitterManager();
         this._emitterManager.enabled = true;
      }
      
      public function update() : void
      {
         this._emitterManager.update();
         ++this._frameCount;
         if(this._frameCount > 60)
         {
            this.handleFPSTimerEvent();
         }
      }
      
      public function get shaker() : Shaker
      {
         return this._shaker;
      }
      
      public function get emitterManager() : EmitterManager
      {
         return this._emitterManager;
      }
      
      private function handleFPSTimerEvent(param1:TimerEvent = null) : void
      {
         var _loc2_:Number = new Date().getTime();
         var _loc3_:Number = _loc2_ - this._latestTS;
         var _loc4_:int = Math.round(1000 / _loc3_ * this._frameCount);
         if(_loc4_ > 0)
         {
            this._averageFPS += (_loc4_ - this._averageFPS) * 0.25;
            if(this._emitterManager.enabled && this._averageFPS < this.EFFECTS_DISABLE_FPS)
            {
               this._emitterManager.enabled = false;
            }
         }
         this._frameCount = 0;
         this._latestTS = _loc2_;
      }
   }
}

