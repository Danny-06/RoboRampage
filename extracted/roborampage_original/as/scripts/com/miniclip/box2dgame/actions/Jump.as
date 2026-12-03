package com.miniclip.box2dgame.actions
{
   public class Jump extends Action
   {
      
      public var factor:Number;
      
      public function Jump(param1:int = 0, param2:Number = 1)
      {
         super(Action.JUMP,param1);
         this.factor = param2;
      }
   }
}

