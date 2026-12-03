package com.miniclip.scrapattack.actors.bosses.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   
   public class FlameRetractingState extends BossState
   {
      
      public function FlameRetractingState(param1:EnemyRobot)
      {
         super(param1,"FlameRetracting",2);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         _navTargetID = NAV_ABOVE_TARGET;
         super.enter(param1);
         nextState = this.fsm.normalState;
      }
   }
}

