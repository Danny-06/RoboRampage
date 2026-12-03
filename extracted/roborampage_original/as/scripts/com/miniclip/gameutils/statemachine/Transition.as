package com.miniclip.gameutils.statemachine
{
   public class Transition extends State
   {
      
      private var _duration:Number;
      
      private var _elapsed:Number;
      
      private var _nextState:State;
      
      public function Transition(param1:Number)
      {
         super();
         this._duration = param1;
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         this.startTransition();
      }
      
      override public function exit() : void
      {
      }
      
      override public function update(param1:Number) : void
      {
         this.stepTransition(param1);
      }
      
      private function startTransition() : void
      {
         this._elapsed = 0;
      }
      
      private function stepTransition(param1:Number) : void
      {
         if(this._nextState)
         {
            _fsm.setNextState(this._nextState);
         }
         this._elapsed += param1;
         if(this._duration >= 0 && this._elapsed >= this._duration && Boolean(_fsm))
         {
            _fsm.gotoNextState();
         }
      }
      
      public function set nextState(param1:State) : void
      {
         this._nextState = param1;
      }
      
      public function get nextState() : State
      {
         return this._nextState;
      }
      
      public function get elapsed() : Number
      {
         return this._elapsed;
      }
      
      protected function get duration() : Number
      {
         return this._duration;
      }
   }
}

