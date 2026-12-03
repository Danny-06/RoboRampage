package com.miniclip.scrapattack.actors.blimps.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   
   public class PreBombing extends BlimpState
   {
      
      public function PreBombing(param1:EnemyRobot)
      {
         super(param1,"hatch_opening",36);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.bombingState;
      }
   }
}

