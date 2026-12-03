package com.miniclip.scrapattack.actors.crazygun.states
{
   import com.miniclip.box2dgame.actions.StopShooting;
   import com.miniclip.box2dgame.actions.Walk;
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   
   public class Cocking extends CrazyGunState
   {
      
      private var _orientation:int;
      
      public function Cocking(param1:EnemyRobot)
      {
         super(param1,"cocking",72);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.attackingState;
         _character.performAction(new StopShooting());
         _character.performAction(new Walk(0));
      }
      
      override public function update(param1:Number) : void
      {
         super.update(param1);
      }
   }
}

