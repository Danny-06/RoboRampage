package com.miniclip.scrapattack.fsm
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   
   public class EnemyStateMachine extends FiniteStateMachine
   {
      
      private var _owner:EnemyRobot;
      
      public function EnemyStateMachine()
      {
         super();
      }
      
      public function setOwner(param1:EnemyRobot) : void
      {
         this._owner = param1;
         this.init();
      }
      
      protected function init() : void
      {
      }
      
      public function get owner() : EnemyRobot
      {
         return this._owner;
      }
   }
}

