package com.miniclip.scrapattack.hud
{
   import flash.display.MovieClip;
   import flash.events.EventDispatcher;
   import flash.events.MouseEvent;
   
   public class Button extends EventDispatcher
   {
      
      private var _button:MovieClip;
      
      private var _onFrame:int;
      
      private var _offFrame:int;
      
      private var _state:Boolean;
      
      public function Button(param1:MovieClip, param2:int, param3:int)
      {
         super();
         this._button = param1;
         this._onFrame = param2;
         this._offFrame = param3;
         param1.buttonMode = true;
         param1.useHandCursor = true;
         param1.addEventListener(MouseEvent.CLICK,this.handleClick);
         this.state = false;
      }
      
      public function set state(param1:Boolean) : void
      {
         this._state = param1;
         this._button.gotoAndStop(this._state ? this._onFrame : this._offFrame);
      }
      
      public function get state() : Boolean
      {
         return this._state;
      }
      
      private function handleClick(param1:MouseEvent) : void
      {
         dispatchEvent(param1);
      }
   }
}

