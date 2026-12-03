package com.miniclip.scrapattack.actors.dronebopper.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import flash.geom.Point;
   
   public class CargoState extends DroneBopperState
   {
      
      public function CargoState(param1:EnemyRobot)
      {
         super(param1,"cargo",5);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.dropState;
         _owner.setPosition(new Point(0,_owner.terrain.surface.highestElevation + _owner.terrain.position.y - 15));
         _owner.setLinearVelocity(new Point(0,0));
      }
      
      override public function navigate(param1:Number) : void
      {
         _flyTarget.x = _owner.target.position.x;
         _flyTarget.y = _owner.terrain.surface.highestElevation + _owner.terrain.position.y - 12;
         super.navigate(param1);
      }
   }
}

