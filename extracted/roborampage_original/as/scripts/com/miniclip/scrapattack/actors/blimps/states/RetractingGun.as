package com.miniclip.scrapattack.actors.blimps.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actions.Aim;
   import com.miniclip.scrapattack.actions.Shield;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import flash.geom.Point;
   
   public class RetractingGun extends BlimpState
   {
      
      public function RetractingGun(param1:EnemyRobot)
      {
         super(param1,"retracting_gun",72);
         _owner.performAction(new Shield(false));
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.getNextState();
         _owner.performAction(new Aim(_character.position.add(new Point(10 * _owner.orientation,2))));
         _character.world.requestSoundEffect(ScrapAttackAudio.BLIMP_RETRACTING_WEAPON);
      }
      
      private function getNextState() : BlimpState
      {
         var _loc1_:BlimpState = null;
         var _loc2_:Number = _owner.target.position.x - _owner.position.x;
         if(_loc2_ / _owner.orientation > 0)
         {
            if(Math.abs(_loc2_) > 2 && Math.random() < 0.6)
            {
               _loc1_ = fsm.preBombingState;
            }
            else
            {
               _loc1_ = fsm.travellingState;
            }
         }
         else
         {
            _loc1_ = fsm.travellingState;
         }
         return _loc1_;
      }
   }
}

