package com.miniclip.box2dgame.actions
{
   import flash.geom.Point;
   
   public class Fly extends Action
   {
      
      public var targetLocation:Point;
      
      public var speed:Number;
      
      public function Fly(param1:Point, param2:Number)
      {
         var _loc3_:int = 0;
         if(param1.x > 0)
         {
            _loc3_ = 1;
         }
         if(param1.x < 0)
         {
            _loc3_ = -1;
         }
         this.targetLocation = param1;
         this.speed = param2;
         super(Action.FLY,_loc3_);
      }
   }
}

