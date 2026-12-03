package com.miniclip.box2dgame.actions
{
   import flash.geom.Point;
   
   public class Shoot extends Action
   {
      
      public var target:Point;
      
      public function Shoot(param1:Point, param2:int = 0)
      {
         super(Action.SHOOT,param2);
         this.target = param1;
      }
   }
}

