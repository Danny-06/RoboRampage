package com.miniclip.scrapattack.hud
{
   import flash.display.Sprite;
   
   public class Component extends Sprite
   {
      
      protected var _width:Number = 100;
      
      protected var _height:Number = 100;
      
      public function Component()
      {
         super();
      }
      
      protected function redraw() : void
      {
      }
      
      override public function get width() : Number
      {
         return this._width;
      }
      
      override public function set width(param1:Number) : void
      {
         this._width = param1;
         this.redraw();
      }
      
      override public function get height() : Number
      {
         return this._height;
      }
      
      override public function set height(param1:Number) : void
      {
         this._height = param1;
         this.redraw();
      }
   }
}

