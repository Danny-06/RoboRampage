package com.miniclip.gameutils.waves
{
   public class Wave
   {
      
      public var type:int;
      
      public var duration:int;
      
      public var items:Vector.<WaveItem>;
      
      public var requiredSize:Number;
      
      public function Wave(param1:int, param2:int, param3:Vector.<WaveItem>, param4:Number)
      {
         super();
         this.type = param1;
         this.duration = param2;
         this.items = param3;
         this.requiredSize = param4;
      }
      
      public function toString() : String
      {
         var _loc1_:String = "[Wave - ";
         _loc1_ += "type:" + this.type;
         _loc1_ += ", duration:" + this.duration;
         _loc1_ += ", reqSize:" + this.requiredSize;
         return _loc1_ + "]";
      }
   }
}

