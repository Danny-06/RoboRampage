package com.miniclip.scrapattack.actors.blimps.states
{
   import com.miniclip.box2dgame.actions.Shoot;
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actions.Aim;
   import com.miniclip.scrapattack.actions.Shield;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import flash.geom.Point;
   
   public class Attack extends BlimpState
   {
      
      public function Attack(param1:EnemyRobot)
      {
         super(param1,"attacking",75);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.retractingState;
         _owner.performAction(new Shield(false));
      }
      
      override public function update(param1:Number) : void
      {
         super.update(param1);
         var _loc2_:Point = _owner.target.position.subtract(new Point(0,2));
         var _loc3_:Number = duration - 15;
         if(elapsed < _loc3_)
         {
            _character.performAction(new Aim(_loc2_));
            _character.performAction(new Shoot(_loc2_));
         }
         else if(elapsed == _loc3_)
         {
            _character.performAction(new Aim(_character.position.add(new Point(10 * _owner.orientation,2))));
         }
      }
   }
}

