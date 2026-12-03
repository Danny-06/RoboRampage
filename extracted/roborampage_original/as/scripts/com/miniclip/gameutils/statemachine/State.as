package com.miniclip.gameutils.statemachine
{
   public class State
   {
      
      protected var _fsm:FiniteStateMachine;
      
      public function State()
      {
         super();
      }
      
      public function enter(param1:FiniteStateMachine) : void
      {
         this._fsm = param1;
      }
      
      public function exit() : void
      {
      }
      
      public function update(param1:Number) : void
      {
      }
   }
}

