package com.miniclip.scrapattack.actors.blimps.states
{
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.blimps.Blimp;
   import com.miniclip.scrapattack.actors.blimps.BlimpStateMachine;
   import com.miniclip.scrapattack.fsm.EnemyRobotState;
   import flash.geom.Point;
   import flash.geom.Rectangle;
   
   public class BlimpState extends EnemyRobotState
   {
      
      public function BlimpState(param1:EnemyRobot, param2:String = "", param3:Number = -1)
      {
         super(param1,param2,param3);
      }
      
      protected function findTargetLocation(param1:Number, param2:Number, param3:Number, param4:Number) : Point
      {
         var _loc5_:Point = new Point();
         var _loc6_:Rectangle = new Rectangle();
         _loc6_.left = Math.min(param1,param2);
         _loc6_.right = Math.max(param1,param2);
         _loc6_.top = Math.min(param3,param4);
         _loc6_.bottom = Math.max(param3,param4);
         _loc5_.x = _loc6_.left + _loc6_.width * Math.random();
         _loc5_.y = _loc6_.top + _loc6_.height * Math.random();
         return _loc5_;
      }
      
      protected function get _owner() : Blimp
      {
         return _character as Blimp;
      }
      
      protected function get fsm() : BlimpStateMachine
      {
         return _fsm as BlimpStateMachine;
      }
   }
}

