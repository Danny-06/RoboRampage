package com.miniclip.scrapattack.actors.bosses.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   
   public class SawRetractingState extends BossState
   {
      
      public function SawRetractingState(param1:EnemyRobot)
      {
         super(param1,"SawRetracting",2);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.normalState;
      }
   }
}

