package com.miniclip.scrapattack.actors.blimps.states
{
   import com.miniclip.box2dgame.actions.Fly;
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import flash.geom.Point;
   
   public class PostBombing extends BlimpState
   {
      
      public function PostBombing(param1:EnemyRobot)
      {
         super(param1,"hatch_closing",36);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.travellingState;
         var _loc2_:Number = _owner.position.x + _owner.orientation * 20;
         var _loc3_:Number = _owner.position.y - 2;
         _owner.performAction(new Fly(new Point(_loc2_,_loc3_),0.25));
      }
   }
}

