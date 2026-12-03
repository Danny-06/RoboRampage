package com.miniclip.gameutils.statemachine
{
   import flash.events.Event;
   import flash.events.EventDispatcher;
   
   public class FiniteStateMachine extends EventDispatcher
   {
      
      protected var _currentState:State;
      
      protected var _prevState:State;
      
      protected var _nextState:State;
      
      public function FiniteStateMachine()
      {
         super();
      }
      
      final public function update(param1:Number = 1) : void
      {
         if(this._currentState)
         {
            this._currentState.update(param1);
         }
      }
      
      final public function changeState(param1:State) : void
      {
         if(param1)
         {
            if(this._currentState)
            {
               this._currentState.exit();
            }
            this._prevState = this._currentState;
            this._currentState = param1;
            this._currentState.enter(this);
            dispatchEvent(new Event(Event.CHANGE,false,false));
         }
      }
      
      final public function gotoPreviousState() : void
      {
         this.changeState(this._prevState);
      }
      
      final public function gotoNextState() : void
      {
         this.changeState(this._nextState);
      }
      
      final public function setNextState(param1:State) : void
      {
         this._nextState = param1;
      }
      
      final public function get currentState() : State
      {
         return this._currentState;
      }
   }
}

