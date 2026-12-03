package com.miniclip.scrapattack.actors.insanesaw.states
{
   import com.miniclip.box2dgame.actions.Walk;
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actions.Shield;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.insanesaw.actions.SpinSaw;
   
   public class Defending extends InsaneSawState
   {
      
      public function Defending(param1:EnemyRobot)
      {
         super(param1,"defending",120);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.followingState;
         _character.performAction(new Shield(true));
         _character.performAction(new SpinSaw(false));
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
            fsm.turningState.orientation = -_owner.orientation;
            _fsm.changeState(fsm.turningState);
            return;
         }
         if(Math.abs(_loc2_) < _owner.sawConfig.chargingThreshold + (Math.random() * 2 - 1))
         {
            _fsm.changeState(fsm.excitedState);
            return;
         }
         _owner.performAction(new Walk(_owner.orientation));
      }
   }
}

