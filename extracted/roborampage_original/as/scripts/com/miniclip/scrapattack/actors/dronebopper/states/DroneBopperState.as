package com.miniclip.scrapattack.actors.dronebopper.states
{
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.dronebopper.DroneBopperActor;
   import com.miniclip.scrapattack.actors.dronebopper.DroneBopperStateMachine;
   import com.miniclip.scrapattack.fsm.EnemyRobotState;
   import flash.geom.Point;
   
   public class DroneBopperState extends EnemyRobotState
   {
      
      protected var _flyTarget:Point = new Point(0,0);
      
      protected var _targetSpeed:Point = new Point(0,0);
      
      public function DroneBopperState(param1:EnemyRobot, param2:String = "", param3:Number = -1)
      {
         super(param1,param2,param3);
      }
      
      public function navigate(param1:Number) : void
      {
         this.fly(this._flyTarget,10,param1);
      }
      
      protected function fly(param1:Point, param2:Number, param3:Number) : void
      {
         param2 = param2 * param3 * 30;
         var _loc4_:Point = this._owner.linearVelocity;
         var _loc5_:Point = param1.subtract(this._owner.position);
         this._targetSpeed.x += _loc5_.x / param2;
         this._targetSpeed.y += _loc5_.y / param2;
         var _loc6_:int = 5;
         this._targetSpeed.x = this._targetSpeed.x > _loc6_ ? _loc6_ : (this._targetSpeed.x < -_loc6_ ? -_loc6_ : this._targetSpeed.x);
         this._targetSpeed.y = this._targetSpeed.y > _loc6_ ? _loc6_ : (this._targetSpeed.y < -_loc6_ ? -_loc6_ : this._targetSpeed.y);
         this._targetSpeed.x *= 0.96;
         this._targetSpeed.y *= 0.96;
         _loc4_.x += (this._targetSpeed.x - _loc4_.x) / 10;
         _loc4_.y += (this._targetSpeed.y - _loc4_.y) / 10;
         this._owner.setLinearVelocity(_loc4_);
      }
      
      protected function get _owner() : DroneBopperActor
      {
         return _character as DroneBopperActor;
      }
      
      protected function get fsm() : DroneBopperStateMachine
      {
         return _fsm as DroneBopperStateMachine;
      }
   }
}

