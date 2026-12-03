package com.miniclip.scrapattack.actors.dronebopper
{
   import com.miniclip.scrapattack.actors.dronebopper.states.CargoState;
   import com.miniclip.scrapattack.actors.dronebopper.states.DropState;
   import com.miniclip.scrapattack.actors.dronebopper.states.FlyState;
   import com.miniclip.scrapattack.fsm.EnemyStateMachine;
   
   public class DroneBopperStateMachine extends EnemyStateMachine
   {
      
      public var flyState:FlyState;
      
      public var dropState:DropState;
      
      public var cargoState:CargoState;
      
      public function DroneBopperStateMachine()
      {
         super();
      }
      
      override protected function init() : void
      {
         this.flyState = new FlyState(owner);
         this.dropState = new DropState(owner);
         this.cargoState = new CargoState(owner);
      }
   }
}

