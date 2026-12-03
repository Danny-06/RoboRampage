package com.miniclip.box2dgame
{
   public class WorldStepDetails
   {
      
      public var dt:Number;
      
      public var velocityIterations:int;
      
      public var positionIterations:int;
      
      public function WorldStepDetails(param1:Number = 0.03333333333333333, param2:int = 10, param3:int = 10)
      {
         super();
         this.dt = param1;
         this.velocityIterations = param2;
         this.positionIterations = param3;
      }
   }
}

