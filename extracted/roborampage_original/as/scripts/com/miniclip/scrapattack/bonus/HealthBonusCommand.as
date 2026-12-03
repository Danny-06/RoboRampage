package com.miniclip.scrapattack.bonus
{
   import com.miniclip.box2dgame.events.SoundMessage;
   import com.miniclip.box2dgame.events.TextMessage;
   import com.miniclip.scrapattack.actors.robome.RoboMe;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   
   public class HealthBonusCommand extends BonusCommand
   {
      
      private var _health:Number;
      
      public function HealthBonusCommand(param1:RoboMe, param2:Number)
      {
         this._health = param2;
         super(param1);
      }
      
      override public function execute() : void
      {
         _target.restoreHealth(this._health);
         _target.world.requestSoundEffect(ScrapAttackAudio.PICKED_UP_BONUS_11);
         _target.world.requestMessage(new SoundMessage(SoundMessage.SOUND,0,ScrapAttackAudio.VOICE_ENERGY_RESTORED,0,500));
         _target.world.requestMessage(new TextMessage(2,"ENERGY RESTORED",""));
      }
   }
}

