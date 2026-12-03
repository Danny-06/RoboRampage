package com.miniclip.scrapattack.actors.blimps.states
{
   import com.miniclip.box2dgame.actions.Fly;
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actions.Shield;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import flash.geom.Point;
   
   public class Travelling extends BlimpState
   {
      
      public function Travelling(param1:EnemyRobot)
      {
         super(param1,"travelling");
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         var _loc2_:Number = _owner.position.x + _owner.orientation * 5;
         var _loc3_:Number = _owner.position.x + _owner.orientation * 8;
         var _loc4_:Number = _owner.terrain.surface.highestElevation + _owner.terrain.position.y - 10;
         var _loc5_:Number = Math.max(_loc4_ - 10,_owner.actionZone.top + 2);
         if(_loc5_ > _loc4_)
         {
            _loc5_ = Math.max(_loc4_ - 10,_owner.actionZone.top);
         }
         _owner.performAction(new Fly(findTargetLocation(_loc2_,_loc3_,_loc4_,_loc5_),2));
         _owner.performAction(new Shield(true));
      }
      
      override public function update(param1:Number) : void
      {
         super.update(param1);
         var _loc2_:Point = _owner.navigator.targetLocation;
         if(_loc2_.subtract(_owner.position).length < 1)
         {
            _fsm.changeState(fsm.deployingState);
         }
      }
      
      override public function takeDamage(param1:Number) : Number
      {
         if(elapsed > 120)
         {
            _fsm.changeState(fsm.deployingState);
         }
         return param1;
      }
   }
}

