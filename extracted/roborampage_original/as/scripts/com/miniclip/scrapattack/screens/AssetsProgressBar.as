package com.miniclip.scrapattack.screens
{
   import assets.WaitingToPlayScreen;
   import flash.events.TimerEvent;
   import flash.utils.Timer;
   
   public class AssetsProgressBar extends WaitingToPlayScreen
   {
      
      private var _tmr:Timer;
      
      public function AssetsProgressBar()
      {
         super();
         progressbar.gotoAndStop(1);
         message.visible = false;
      }
      
      public function update(param1:Number) : void
      {
         var _loc2_:int = int(param1);
         _loc2_ = Math.max(1,Math.min(100,_loc2_));
         progressbar.gotoAndStop(_loc2_);
      }
      
      public function show() : void
      {
         this._tmr = new Timer(500,1);
         this._tmr.addEventListener(TimerEvent.TIMER_COMPLETE,this.handleTimerComplete,false,0,true);
         this._tmr.start();
      }
      
      private function handleTimerComplete(param1:TimerEvent) : void
      {
         this._tmr.removeEventListener(TimerEvent.TIMER_COMPLETE,this.handleTimerComplete);
         message.visible = true;
      }
   }
}

