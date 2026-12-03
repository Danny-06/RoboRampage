package com.miniclip.scrapattack.rendering.utils
{
   import fl.transitions.Tween;
   import flash.utils.clearTimeout;
   import flash.utils.setTimeout;
   
   public class DelayedTween extends Tween
   {
      
      private var _delaySecs:Number;
      
      private var _intervalId:Number;
      
      public function DelayedTween(param1:Object, param2:String, param3:Function, param4:Number, param5:Number, param6:Number, param7:Boolean = false, param8:Number = 0)
      {
         if(param7)
         {
            this._delaySecs = param8 * 1000;
         }
         else
         {
            this._delaySecs = param8;
         }
         super(param1,param2,param3,param4,param5,param6,param7);
      }
      
      override public function start() : void
      {
         clearTimeout(this._intervalId);
         this._intervalId = setTimeout(this.delayedstart,this._delaySecs);
      }
      
      override public function stop() : void
      {
         clearTimeout(this._intervalId);
         super.stop();
      }
      
      override public function fforward() : void
      {
         clearTimeout(this._intervalId);
         super.fforward();
      }
      
      private function delayedstart() : void
      {
         clearTimeout(this._intervalId);
         super.start();
      }
   }
}

