package com.miniclip.scrapattack.actors.bosses.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   
   public class FlameIdleState extends BossState
   {
      
      public function FlameIdleState(param1:EnemyRobot)
      {
         super(param1,"FlameIdle",3);
         _navSpeed = 5 / 3;
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         _navTargetID = NAV_ABOVE_TARGET;
         super.enter(param1);
         nextState = this.fsm.flameAttackState;
      }
   }
}

