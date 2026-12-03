package com.miniclip.scrapattack.actors.robome.states
{
   import com.miniclip.scrapattack.actors.Robot;
   import com.miniclip.scrapattack.fsm.RobotState;
   
   public class Standing extends RobotState
   {
      
      private var _offGroundElapsed:Number = 0;
      
      public function Standing(param1:Robot)
      {
         super(param1,"running");
      }
      
      override public function update(param1:Number) : void
      {
      }
   }
}

