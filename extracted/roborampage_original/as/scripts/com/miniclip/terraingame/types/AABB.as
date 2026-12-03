package com.miniclip.terraingame.types
{
   import Box2D.Collision.b2AABB;
   import flash.geom.Rectangle;
   
   public class AABB extends b2AABB
   {
      
      public function AABB(param1:b2AABB = null)
      {
         super();
         if(param1)
         {
            this.lowerBound = param1.lowerBound.Copy();
            this.upperBound = param1.upperBound.Copy();
         }
      }
      
      public function fromRectangle(param1:Rectangle) : void
      {
         this.upperBound.x = param1.left;
         this.upperBound.y = param1.top;
         this.lowerBound.x = param1.right;
         this.lowerBound.y = param1.bottom;
      }
      
      public function union(param1:AABB) : AABB
      {
         var _loc4_:b2AABB = null;
         var _loc2_:Boolean = this.width != 0 && this.height != 0;
         var _loc3_:Boolean = param1.width != 0 && param1.height != 0;
         if(_loc2_ && _loc3_)
         {
            _loc4_ = b2AABB.Combine(this,param1);
            this.upperBound.x = _loc4_.upperBound.x;
            this.upperBound.y = _loc4_.upperBound.y;
            this.lowerBound.x = _loc4_.lowerBound.x;
            this.lowerBound.y = _loc4_.lowerBound.y;
         }
         else if(!_loc2_ && _loc3_)
         {
            this.lowerBound = param1.lowerBound.Copy();
            this.upperBound = param1.upperBound.Copy();
         }
         return this;
      }
      
      public function get width() : Number
      {
         return upperBound.x - lowerBound.x;
      }
      
      public function get height() : Number
      {
         return upperBound.y - lowerBound.y;
      }
      
      public function toString() : String
      {
         return "[AABB " + this.toRectangle() + "]";
      }
      
      public function toRectangle() : Rectangle
      {
         return new Rectangle(lowerBound.x,upperBound.y,upperBound.x - lowerBound.x,upperBound.y - lowerBound.y);
      }
   }
}

