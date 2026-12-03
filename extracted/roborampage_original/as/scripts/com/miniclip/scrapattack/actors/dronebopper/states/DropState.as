package com.miniclip.scrapattack.actors.dronebopper.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import flash.geom.Point;
   
   public class DropState extends DroneBopperState
   {
      
      private var _weaponsBits:uint;
      
      public function DropState(param1:EnemyRobot, param2:uint = 0)
      {
         this._weaponsBits = param2;
         super(param1,"drop",2);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         var _loc2_:Point = null;
         super.enter(param1);
         nextState = this.fsm.flyState;
         if(_owner.cargo != null)
         {
            _loc2_ = _owner.position.clone();
            _loc2_.y += 4;
            _owner.cargo.setPosition(_loc2_.add(new Point(0,-1)));
            _owner.cargo.setLinearVelocity(_owner.linearVelocity.clone());
            _owner.world.addActor(_owner.cargo);
            _owner.cargo = null;
         }
      }
      
      override public function navigate(param1:Number) : void
      {
         _flyTarget.x = _owner.target.position.x;
         _flyTarget.y = _owner.terrain.surface.highestElevation + _owner.terrain.position.y - 12;
         super.navigate(param1);
      }
   }
}

