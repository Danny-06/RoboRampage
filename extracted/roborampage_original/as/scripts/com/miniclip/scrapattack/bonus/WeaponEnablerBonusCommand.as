package com.miniclip.scrapattack.bonus
{
   import com.miniclip.scrapattack.actors.robome.RoboMe;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   
   public class WeaponEnablerBonusCommand extends BonusCommand
   {
      
      private var _weaponIndx:uint;
      
      public function WeaponEnablerBonusCommand(param1:RoboMe, param2:uint)
      {
         super(param1);
         this._weaponIndx = param2;
      }
      
      override public function execute() : void
      {
         _target.enableWeapon(this._weaponIndx);
         _target.selectWeapon(this._weaponIndx);
         _target.world.requestSoundEffect(ScrapAttackAudio.PICKED_UP_BONUS_15);
      }
   }
}

