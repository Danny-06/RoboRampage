package com.miniclip.scrapattack.bonus
{
   import com.miniclip.scrapattack.actors.robome.RoboMe;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   
   public class WeaponUpgradeBonusCommand extends BonusCommand
   {
      
      private var _weaponIndx:int;
      
      public function WeaponUpgradeBonusCommand(param1:RoboMe, param2:int)
      {
         super(param1);
         this._weaponIndx = param2;
      }
      
      override public function execute() : void
      {
         _target.upgradeWeapon(this._weaponIndx);
         if(this._weaponIndx > -1)
         {
            _target.selectWeapon(this._weaponIndx);
         }
         _target.world.requestSoundEffect(ScrapAttackAudio.PICKED_UP_BONUS_15);
      }
   }
}

