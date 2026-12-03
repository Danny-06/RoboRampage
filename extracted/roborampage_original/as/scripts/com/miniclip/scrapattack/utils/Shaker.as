package com.miniclip.scrapattack.utils
{
   import flash.geom.Point;
   
   public class Shaker
   {
      
      private var _shake:Point;
      
      private var _shakeVelocity:Point;
      
      private var _counter:int = 0;
      
      public function Shaker()
      {
         super();
         this._shake = new Point();
         this._shakeVelocity = new Point();
      }
      
      public function shake(param1:Number) : void
      {
         var _loc2_:Number = Math.random() * Math.PI * 2;
         this._shakeVelocity.x = Math.cos(_loc2_) * param1;
         this._shakeVelocity.y = Math.sin(_loc2_) * param1;
         this._counter = 40;
      }
      
      public function update() : void
      {
         if(--this._counter <= 0)
         {
            return;
         }
         this._shakeVelocity.x += (0 - this._shake.x) / 3;
         this._shakeVelocity.y += (0 - this._shake.y) / 3;
         this._shake.x += this._shakeVelocity.x;
         this._shake.y += this._shakeVelocity.y;
         this._shakeVelocity.x *= 0.9;
         this._shakeVelocity.y *= 0.9;
      }
      
      public function get offset() : Point
      {
         return this._shake;
      }
   }
}

