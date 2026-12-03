package com.miniclip.scrapattack.actors.crazygun.states
{
   import com.miniclip.box2dgame.actions.Walk;
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   
   public class Following extends CrazyGunState
   {
      
      public function Following(param1:EnemyRobot)
      {
         super(param1,"walking");
      }
      
      private function calculate() : void
      {
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
      }
      
      override protected function applyTargetRules() : void
      {
         if(_distanceToTarget < _owner.crazyGunConfig.retreatDistance && _owner.canRetreat())
         {
            if(_distanceToTarget < _owner.crazyGunConfig.criticalDistance)
            {
               _fsm.changeState(fsm.attackingState);
            }
            else
            {
               _character.performAction(new Walk(-_owner.orientation));
            }
         }
         else if(_distanceToTarget < _owner.crazyGunConfig.shootingDistance)
         {
            _fsm.changeState(fsm.cockingState);
         }
         else
         {
            if(!_orientedToTarget)
            {
               fsm.turningState.orientation = -_owner.orientation;
               _fsm.changeState(fsm.turningState);
               return;
            }
            if(_distanceToTarget < _owner.crazyGunConfig.granadeDistance && _owner.canRetreat())
            {
               if(Math.random() < 0.3)
               {
                  _fsm.changeState(fsm.throwingState);
               }
            }
            else
            {
               _character.performAction(new Walk(_owner.orientation));
            }
         }
      }
   }
}

