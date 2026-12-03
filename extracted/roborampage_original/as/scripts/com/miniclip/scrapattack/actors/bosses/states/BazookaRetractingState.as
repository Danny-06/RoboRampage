package com.miniclip.scrapattack.actors.bosses.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   
   public class BazookaRetractingState extends BossState
   {
      
      public function BazookaRetractingState(param1:EnemyRobot)
      {
         _navTargetID = NAV_ABOVE_TARGET;
         _navSpeed = 5;
         super(param1,"BazookaRetracting",2);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.normalState;
      }
   }
}

