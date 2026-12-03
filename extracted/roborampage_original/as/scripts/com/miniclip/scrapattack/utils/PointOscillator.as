package com.miniclip.scrapattack.utils
{
   import flash.geom.Point;
   
   public class PointOscillator
   {
      
      private var _p0:Point;
      
      private var _p1:Point;
      
      private var _pnt:Point;
      
      private var _turnedOn:Boolean;
      
      private var _oscillation:Oscillation;
      
      private var _iterator:int;
      
      public function PointOscillator(param1:Point, param2:Point, param3:Oscillation)
      {
         super();
         this._p0 = param1;
         this._p1 = param2;
         this._oscillation = param3;
         this._pnt = this._p0.clone();
      }
      
      public function step() : void
      {
         var _loc1_:Number = this._oscillation.getValue(this._iterator);
         this._pnt.x = (this._p1.x - this._p0.x) * _loc1_ + this._p0.x;
         this._pnt.y = (this._p1.y - this._p0.y) * _loc1_ + this._p0.y;
         ++this._iterator;
      }
      
      public function get currentPnt() : Point
      {
         return this._pnt;
      }
      
      public function get p0() : Point
      {
         return this._p0;
      }
      
      public function get p1() : Point
      {
         return this._p1;
      }
      
      public function set p0(param1:Point) : void
      {
         this._p0 = param1;
      }
      
      public function set p1(param1:Point) : void
      {
         this._p1 = param1;
      }
   }
}

