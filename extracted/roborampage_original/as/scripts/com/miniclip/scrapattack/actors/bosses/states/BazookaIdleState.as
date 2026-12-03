package com.miniclip.scrapattack.actors.bosses.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   
   public class BazookaIdleState extends BossState
   {
      
      public function BazookaIdleState(param1:EnemyRobot)
      {
         super(param1,"BazookaIdle",3);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.bazookaRetractingState;
      }
   }
}

