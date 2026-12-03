package com.miniclip.scrapattack.actors.bosses.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   
   public class BazookaDeployingState extends BossState
   {
      
      public function BazookaDeployingState(param1:EnemyRobot)
      {
         super(param1,"BazookaDeploying",3);
         _navTargetID = NAV_ABOVE_TARGET;
         _navSpeed = 5 / 3;
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.bazookaAttackState;
      }
   }
}

