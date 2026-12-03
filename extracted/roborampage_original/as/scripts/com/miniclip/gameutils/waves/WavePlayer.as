package com.miniclip.gameutils.waves
{
   import flash.events.EventDispatcher;
   import flash.events.TimerEvent;
   import flash.utils.Timer;
   
   public class WavePlayer extends EventDispatcher
   {
      
      private var _waves:Vector.<Wave>;
      
      private var _currentWave:Wave;
      
      private var _waveIndx:uint = 0;
      
      private var _tmr:Timer;
      
      private var _step:int;
      
      private var _elapsedTime:int;
      
      private var _indx:uint = 0;
      
      public function WavePlayer(param1:Vector.<Wave>, param2:int = 500, param3:uint = 0)
      {
         super();
         this._waves = param1;
         this._step = param2;
         this._tmr = new Timer(this._step,0);
         this._tmr.addEventListener(TimerEvent.TIMER,this.handleTimer);
         this._waveIndx = param3;
      }
      
      public function addWave(param1:Wave) : Wave
      {
         this._waves.push(param1);
         return param1;
      }
      
      public function start() : void
      {
         this.startWave(this._waveIndx);
      }
      
      public function pause() : void
      {
         if(this._tmr)
         {
            this._tmr.stop();
         }
      }
      
      public function resume() : void
      {
         if(this._tmr)
         {
            this._tmr.start();
         }
      }
      
      public function startWave(param1:uint) : void
      {
         this._elapsedTime = 0;
         this._waveIndx = param1;
         this._currentWave = this._waves[param1];
         this._indx = 0;
         this._tmr.start();
      }
      
      public function nextWave() : void
      {
         ++this._waveIndx;
         if(this._waveIndx < this._waves.length)
         {
            this.startWave(this._waveIndx);
         }
      }
      
      private function checkList() : void
      {
         if(this._indx >= this._currentWave.items.length)
         {
            return;
         }
         var _loc1_:WaveItem = this._currentWave.items[this._indx];
         if(this._elapsedTime >= _loc1_.time)
         {
            dispatchEvent(new WavePlayerEvent(WavePlayerEvent.SPAWN,_loc1_));
            ++this._indx;
            this.checkList();
         }
      }
      
      private function handleTimer(param1:TimerEvent) : void
      {
         this.checkList();
         this._elapsedTime += this._step;
         var _loc2_:Boolean = false;
         _loc2_ = this._currentWave.type == WaveTypes.TIMED && this._elapsedTime > this._currentWave.duration || this._currentWave.type == WaveTypes.SKIP;
         if(_loc2_)
         {
            this.pause();
            dispatchEvent(new WavePlayerEvent(WavePlayerEvent.WAVE_FINISHED));
         }
      }
      
      public function get currentWave() : Wave
      {
         return this._currentWave;
      }
      
      public function get lastWave() : Wave
      {
         return this._waves[this._waves.length - 1];
      }
   }
}

