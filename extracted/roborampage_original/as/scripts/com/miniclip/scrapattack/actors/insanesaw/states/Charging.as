package com.miniclip.scrapattack.actors.insanesaw.states
{
   import com.miniclip.box2dgame.actions.Run;
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actions.Shield;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.insanesaw.actions.SpinSaw;
   
   public class Charging extends InsaneSawState
   {
      
      public function Charging(param1:EnemyRobot)
      {
         super(param1,"charging");
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         _character.performAction(new Shield(false));
         _character.performAction(new SpinSaw(true));
      }
      
      override public function update(param1:Number) : void
      {
         super.update(param1);
         if(!_owner.target)
         {
            return;
         }
         var _loc2_:Number = _owner.target.position.x - _owner.position.x;
         if(_owner.orientation / _loc2_ < 0)
         {
            this.fsm.turningState.orientation = -_owner.orientation;
            _fsm.changeState(this.fsm.turningState);
            return;
         }
         if(Math.abs(_loc2_) > _owner.sawConfig.followingThreshold + (Math.random() * 2 - 1))
         {
            _fsm.changeState(this.fsm.followingState);
            return;
         }
         _character.performAction(new Run(_owner.orientation));
      }
   }
}

