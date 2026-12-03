package com.miniclip.scrapattack.actors.crazygun.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   
   public class Cackling extends CrazyGunState
   {
      
      public function Cackling(param1:EnemyRobot)
      {
         super(param1,"cackling",60);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.followingState;
         this._character.world.requestSoundEffect(ScrapAttackAudio.CRAZY_GUN_CACKLE);
      }
      
      override protected function applyTargetRules() : void
      {
         if(_distanceToTarget < _owner.crazyGunConfig.retreatDistance || _owner.canRetreat() == false)
         {
            _fsm.changeState(fsm.followingState);
         }
      }
   }
}

