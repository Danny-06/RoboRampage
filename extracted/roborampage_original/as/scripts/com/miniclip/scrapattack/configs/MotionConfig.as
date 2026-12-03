package com.miniclip.scrapattack.configs
{
   public class MotionConfig
   {
      
      public var walkSpeed:Number = 0.2;
      
      public var runSpeed:Number = 0.3;
      
      public var wheelRatio:Number = 10;
      
      public var speedLimit:Number = 5;
      
      public function MotionConfig()
      {
         super();
      }
      
      public function toString() : String
      {
         var _loc1_:String = "";
         _loc1_ += "{ MotionConfig ( ";
         _loc1_ += this.walkSpeed + ", ";
         _loc1_ += this.runSpeed + ", ";
         _loc1_ += this.wheelRatio + ", ";
         return _loc1_ + (this.speedLimit + " ) }");
      }
   }
}

