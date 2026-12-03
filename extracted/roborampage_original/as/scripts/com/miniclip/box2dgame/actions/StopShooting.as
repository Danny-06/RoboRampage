package com.miniclip.box2dgame.actions
{
   import flash.geom.Point;
   
   public class StopShooting extends Action
   {
      
      public var target:Point;
      
      public function StopShooting(param1:int = 0)
      {
         super(Action.STOP_SHOOTING,param1);
      }
   }
}

