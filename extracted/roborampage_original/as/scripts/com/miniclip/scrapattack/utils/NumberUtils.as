package com.miniclip.scrapattack.utils
{
   public class NumberUtils
   {
      
      public function NumberUtils()
      {
         super();
      }
      
      public static function bin2uint(param1:String) : uint
      {
         var _loc5_:String = null;
         var _loc2_:uint = uint(param1.length);
         var _loc3_:uint = 0;
         var _loc4_:uint = 0;
         while(_loc4_ < _loc2_)
         {
            _loc5_ = param1.charAt(_loc2_ - 1 - _loc4_);
            if(_loc5_ != "0")
            {
               _loc3_ += Math.pow(2,_loc4_);
            }
            _loc4_++;
         }
         return _loc3_;
      }
   }
}

