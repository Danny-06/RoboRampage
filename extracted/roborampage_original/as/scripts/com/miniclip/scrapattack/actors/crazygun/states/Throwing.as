package com.miniclip.scrapattack.actors.crazygun.states
{
   import com.miniclip.box2dgame.actions.Walk;
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.crazygun.CrazyGun;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   
   public class Throwing extends CrazyGunState
   {
      
      private var _armed:Boolean;
      
      public function Throwing(param1:EnemyRobot)
      {
         super(param1,"throwing",72);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.cacklingState;
         _character.performAction(new Walk(0));
         this._armed = true;
         _character.world.requestSoundEffect(ScrapAttackAudio.CRAZY_GUN_THROWING_GRENADE);
      }
      
      override public function update(param1:Number) : void
      {
         super.update(param1);
         if(elapsed > 45 && this._armed)
         {
            (_character as CrazyGun).throwGranade();
            this._armed = false;
         }
      }
      
      override public function exit() : void
      {
         _character.performAction(new Walk(_owner.orientation));
         super.exit();
      }
   }
}

