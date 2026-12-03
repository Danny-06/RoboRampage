package com.miniclip.scrapattack.actors.crazygun.states
{
   import com.miniclip.box2dgame.actions.Shoot;
   import com.miniclip.box2dgame.actions.StopShooting;
   import com.miniclip.box2dgame.actions.Walk;
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actions.Aim;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.crazygun.CrazyGun;
   import flash.geom.Point;
   
   public class Attacking extends CrazyGunState
   {
      
      public function Attacking(param1:EnemyRobot)
      {
         super(param1,"attacking",120);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.cacklingState;
      }
      
      override protected function applyTargetRules() : void
      {
         if(!_orientedToTarget)
         {
            fsm.turningState.orientation = -_owner.orientation;
            _fsm.changeState(fsm.turningState);
            return;
         }
         if(_owner.canRetreat() == false)
         {
            _character.performAction(new Walk(_owner.orientation));
         }
         else if(_distanceToTarget < _owner.crazyGunConfig.retreatDistance && _owner.canRetreat())
         {
            _character.performAction(new Walk(-_owner.orientation));
         }
         else
         {
            _character.performAction(new Walk(0));
         }
         var _loc1_:Point = _owner.target.position.subtract(new Point(0,2));
         var _loc2_:Number = duration - 15;
         if(elapsed < _loc2_)
         {
            _character.performAction(new Aim(_loc1_));
            _character.performAction(new Shoot(_loc1_));
         }
         else if(elapsed == _loc2_)
         {
            if((_character as CrazyGun).weapon.isShooting)
            {
               _character.performAction(new StopShooting());
            }
            _character.performAction(new Aim(_character.position.add(new Point(10 * _owner.orientation,-0.5))));
         }
      }
   }
}

