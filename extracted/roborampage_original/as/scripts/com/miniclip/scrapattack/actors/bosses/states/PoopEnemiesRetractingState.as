package com.miniclip.scrapattack.actors.bosses.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   
   public class PoopEnemiesRetractingState extends BossState
   {
      
      public function PoopEnemiesRetractingState(param1:EnemyRobot)
      {
         super(param1,"PoopEnemiesRetracting",2);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.normalState;
      }
   }
}

