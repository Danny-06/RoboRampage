package com.miniclip.scrapattack.actors.robome.states
{
   import com.miniclip.scrapattack.actors.LandRobot;
   import com.miniclip.scrapattack.actors.Robot;
   import com.miniclip.scrapattack.actors.robome.RoboMeStateMachine;
   import com.miniclip.scrapattack.fsm.RobotState;
   
   public class Jumping extends RobotState
   {
      
      public function Jumping(param1:Robot)
      {
         super(param1,"jumping");
      }
      
      override public function update(param1:Number) : void
      {
         super.update(param1);
         if(elapsed >= 3)
         {
            if((_character as LandRobot).onGround)
            {
               (_fsm as RoboMeStateMachine).changeToRunning();
            }
         }
      }
   }
}

