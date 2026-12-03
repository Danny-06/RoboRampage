package com.miniclip.scrapattack.utils
{
   import flash.geom.Point;
   
   public class BulletInfo
   {
      
      public var position:Point;
      
      public var velocity:Point;
      
      public var pivot:Point;
      
      public function BulletInfo(param1:Point = null, param2:Point = null, param3:Point = null)
      {
         super();
         this.position = param1;
         this.velocity = param2;
         this.pivot = param3;
      }
   }
}

