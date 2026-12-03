package com.miniclip.scrapattack.utils
{
   public class Pulse implements Oscillation
   {
      
      public var v0:Number;
      
      public var v1:Number;
      
      public var t1:Number;
      
      public var t2:Number;
      
      public var t3:Number;
      
      public var t4:Number;
      
      public function Pulse(param1:Number, param2:Number, param3:Number, param4:Number, param5:Number, param6:Number)
      {
         super();
         this.v0 = param1;
         this.v1 = param2;
         this.t1 = param3;
         this.t2 = param4;
         this.t3 = param5;
         this.t4 = param6;
      }
      
      public function getValue(param1:Number) : Number
      {
         param1 %= this.t4;
         var _loc2_:Number = 0;
         if(param1 > this.t1 && param1 <= this.t2)
         {
            _loc2_ = (param1 - this.t1) / (this.t2 - this.t1);
         }
         if(param1 > this.t2 && param1 <= this.t3)
         {
            _loc2_ = 1;
         }
         if(param1 > this.t3 && param1 <= this.t4)
         {
            _loc2_ = 1 - (param1 - this.t3) / (this.t4 - this.t3);
         }
         return (this.v1 - this.v0) * _loc2_ + this.v0;
      }
   }
}

