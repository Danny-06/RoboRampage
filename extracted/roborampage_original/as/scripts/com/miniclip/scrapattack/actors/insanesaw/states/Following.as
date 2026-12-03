package com.miniclip.scrapattack.actors.insanesaw.states
{
   import com.miniclip.box2dgame.actions.Walk;
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actions.Shield;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.insanesaw.actions.SpinSaw;
   
   public class Following extends InsaneSawState
   {
      
      public function Following(param1:EnemyRobot)
      {
         super(param1,"following");
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         _character.performAction(new Shield(_owner.sawConfig.aggressiveness > 2));
         _character.performAction(new SpinSaw(_owner.sawConfig.aggressiveness > 2));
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
         _character.performAction(new Walk(_owner.orientation));
      }
      
      override public function takeDamage(param1:Number) : Number
      {
         var _loc2_:Number = super.takeDamage(param1);
         if(_owner.sawConfig.aggressiveness > 2)
         {
            _fsm.changeState(fsm.defendingState);
         }
         return _loc2_;
      }
   }
}

