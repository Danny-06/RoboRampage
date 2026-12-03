package com.miniclip.scrapattack.actors.bosses.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   
   public class GunRetractingState extends BossState
   {
      
      public function GunRetractingState(param1:EnemyRobot)
      {
         super(param1,"GunRetracting",2);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.normalState;
      }
   }
}

