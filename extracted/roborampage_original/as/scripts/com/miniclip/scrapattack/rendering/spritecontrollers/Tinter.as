package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import flash.display.DisplayObject;
   import flash.geom.ColorTransform;
   
   public class Tinter
   {
      
      private var _running:Boolean;
      
      private var _duration:uint;
      
      private var _elapsed:uint;
      
      private var _colorTransform:ColorTransform;
      
      private var _targets:Vector.<DisplayObject>;
      
      private var _targetCount:uint;
      
      public function Tinter(param1:ColorTransform, param2:uint, param3:Vector.<DisplayObject>)
      {
         super();
         this._duration = param2;
         this._colorTransform = param1;
         this._targets = param3;
      }
      
      public function start() : void
      {
         this._elapsed = 0;
         this._running = true;
         this._targetCount = this._targets.length;
      }
      
      public function update() : void
      {
         var _loc1_:int = 0;
         var _loc2_:ColorTransform = null;
         if(!this._running)
         {
            return;
         }
         if(this._elapsed > this._duration)
         {
            _loc2_ = new ColorTransform();
            this._running = false;
         }
         else
         {
            _loc2_ = this._colorTransform;
         }
         _loc1_ = 0;
         while(_loc1_ < this._targetCount)
         {
            this._targets[_loc1_].transform.colorTransform = _loc2_;
            _loc1_++;
         }
         ++this._elapsed;
      }
   }
}

