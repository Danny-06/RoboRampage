package com.miniclip.scrapattack.actors.insanesaw.states
{
   import com.miniclip.box2dgame.actions.Turn;
   import com.miniclip.box2dgame.actions.Walk;
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actions.Shield;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.insanesaw.actions.SpinSaw;
   
   public class Turning extends InsaneSawState
   {
      
      private var _orientation:int;
      
      public function Turning(param1:EnemyRobot, param2:int)
      {
         super(param1,"turning",96);
         this._orientation = param2;
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         _character.performAction(new Shield(false));
         _character.performAction(new SpinSaw(false));
         super.enter(param1);
         nextState = this.fsm.followingState;
         _character.performAction(new Turn(this._orientation));
         _character.performAction(new Walk(0));
      }
      
      public function get orientation() : int
      {
         return this._orientation;
      }
      
      public function set orientation(param1:int) : void
      {
         this._orientation = param1;
      }
   }
}

