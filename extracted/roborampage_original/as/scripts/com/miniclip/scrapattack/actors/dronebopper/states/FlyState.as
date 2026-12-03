package com.miniclip.scrapattack.actors.dronebopper.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   
   public class FlyState extends DroneBopperState
   {
      
      public function FlyState(param1:EnemyRobot)
      {
         super(param1,"fly",6);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.cargoState;
         _flyTarget.x = _owner.orientation == 1 ? _owner.terrain.position.x + _owner.terrain.surface.width : 0;
         _flyTarget.y = _owner.target.position.y - 15;
      }
      
      override public function exit() : void
      {
         _owner.world.removeActor(_owner);
      }
   }
}

