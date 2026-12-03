package com.miniclip.box2dgame.utils
{
   import flash.geom.Point;
   
   public class PointUtils
   {
      
      public function PointUtils()
      {
         super();
      }
      
      public static function isValid(param1:Point) : Boolean
      {
         return param1.x is Number && param1.y is Number && (!isNaN(param1.x) || !isNaN(param1.y));
      }
      
      public static function randomize(param1:Point, param2:Number, param3:Number, param4:Boolean = false) : void
      {
         param2 = Math.random() - 0.5 * param2;
         param3 = Math.random() - 0.5 * param2;
         if(!param4)
         {
            param1.x *= 1 + param2;
            param1.y *= 1 + param3;
         }
         else
         {
            param1.x += param2;
            param1.y += param3;
         }
      }
   }
}

