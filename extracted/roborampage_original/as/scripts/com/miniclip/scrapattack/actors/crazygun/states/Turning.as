package com.miniclip.scrapattack.actors.crazygun.states
{
   import com.miniclip.box2dgame.actions.StopShooting;
   import com.miniclip.box2dgame.actions.Turn;
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actions.Aim;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import flash.geom.Point;
   
   public class Turning extends CrazyGunState
   {
      
      private var _orientation:int;
      
      public function Turning(param1:EnemyRobot, param2:int)
      {
         super(param1,"turning",39);
         this._orientation = param2;
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.followingState;
         _character.performAction(new StopShooting());
         _character.performAction(new Turn(this._orientation));
         _character.performAction(new Aim(_character.position.add(new Point(10 * _owner.orientation,-0.5))));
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

