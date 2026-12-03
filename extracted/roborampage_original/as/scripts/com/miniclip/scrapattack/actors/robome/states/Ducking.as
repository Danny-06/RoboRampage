package com.miniclip.scrapattack.actors.robome.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.Robot;
   import com.miniclip.scrapattack.fsm.RobotState;
   import flash.geom.Point;
   
   public class Ducking extends RobotState
   {
      
      public function Ducking(param1:Robot)
      {
         super(param1,"ducking",-1);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         _character.setPosition(new Point(_character.position.x,_character.position.y + 1.6));
      }
      
      override public function exit() : void
      {
         _character.setPosition(new Point(_character.position.x,_character.position.y - 0.4));
      }
      
      override public function update(param1:Number) : void
      {
      }
   }
}

