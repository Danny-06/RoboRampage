package com.miniclip.scrapattack.gadgets
{
   import com.miniclip.box2dgame.actors.CharacterActor;
   import com.miniclip.box2dgame.events.TextMessage;
   import com.miniclip.scrapattack.awards.AwardsManager;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import flash.geom.Point;
   
   public class Tazer extends UpgradeableGun
   {
      
      private var _tazerTargetFinder:TazerTargetFinder;
      
      private var _damagePerFrame:Number = 0.5;
      
      private var _gunPosRelative:Point;
      
      private var _gunVectorRelative:Point;
      
      public function Tazer(param1:CharacterActor)
      {
         super(param1);
         _symbolID = "Tazer";
         reloadTime = 30;
         _actionTime = reloadTime + 1;
         ammunitionSpeed = 2;
         automaticRepetition = true;
         length = 2.4;
         ammunition = -1;
         position = new Point(0,-2.35);
         this._gunPosRelative = new Point(0,0);
         this._gunVectorRelative = new Point(0,0);
         this._tazerTargetFinder = new TazerTargetFinder(param1);
         _sound = ScrapAttackAudio.TAZER_BUZZING_01;
      }
      
      override protected function perform() : Boolean
      {
         this.updateGunPos();
         this._tazerTargetFinder.updateTargets(this._gunPosRelative,this._gunVectorRelative,_upgradeLevel);
         decreaseAmmo();
         return true;
      }
      
      override protected function onStep() : void
      {
         _bulletInfoIsCached = false;
         if(Boolean(_target) && _inUse)
         {
            this.updateGunPos();
            this._tazerTargetFinder.stepRays(this._gunPosRelative,this._gunVectorRelative,this._damagePerFrame);
            decreaseAmmo();
         }
         else
         {
            this._tazerTargetFinder.resetAllRays();
         }
      }
      
      override protected function downgradeToNextLevelWithAmmo() : void
      {
         super.downgradeToNextLevelWithAmmo();
         this._tazerTargetFinder.resetAllRays();
      }
      
      override public function switchToThisWeapon() : void
      {
         _owner.world.requestSoundEffect(ScrapAttackAudio.TAZER_PREPARING);
      }
      
      override public function switchToAnotherWeapon() : void
      {
         this._tazerTargetFinder.resetAllRays();
      }
      
      override public function startShooting() : void
      {
         super.startShooting();
         _owner.world.requestSoundEffect(_sound);
      }
      
      override public function stopShooting() : void
      {
         super.stopShooting();
         this._tazerTargetFinder.resetAllRays();
         _owner.world.requestSoundEffectStop(_sound);
      }
      
      private function updateGunPos() : void
      {
         var _loc1_:Point = this.position.add(_owner.position);
         var _loc2_:Point = new Point(_target.x - _loc1_.x,_target.y - _loc1_.y);
         var _loc3_:Point = _loc2_.clone();
         _loc3_.normalize(length);
         this._gunVectorRelative = _loc3_.clone();
         _loc3_ = _loc3_.add(_loc1_);
         this._gunPosRelative = _loc3_.subtract(_owner.position);
      }
      
      override public function upgradeToLevel(param1:int) : Boolean
      {
         var _loc2_:Boolean = super.upgradeToLevel(param1);
         switch(param1)
         {
            case 1:
               _maxAmmo = -1;
               break;
            case 2:
               _ammunitionByLevel[2] += 500;
               _maxAmmo = _ammunitionByLevel[2];
               _maxAmmunitionByLevel[2] = _maxAmmo;
               break;
            case 3:
               _ammunitionByLevel[3] += 500;
               _maxAmmo = _ammunitionByLevel[3];
               _maxAmmunitionByLevel[3] = _maxAmmo;
               break;
            case 4:
            case 5:
               _ammunitionByLevel[4] += 500;
               _maxAmmo = _ammunitionByLevel[4];
               _maxAmmunitionByLevel[4] = _maxAmmo;
               _owner.world.giveAward(AwardsManager.AWARD_TAZER_ON_MAX);
               _owner.world.requestMessage(new TextMessage(2,"TASER ON MAX!",""));
         }
         this.upgradeGunSettingsCurrLevel();
         return _loc2_;
      }
      
      override protected function upgradeGunSettingsCurrLevel() : void
      {
         var _loc1_:Number = 30;
         _owner.world.requestSoundEffectStop(_sound);
         switch(_upgradeLevel)
         {
            case 1:
               _sound = ScrapAttackAudio.TAZER_BUZZING_01;
               this._damagePerFrame = 0.5;
               this._tazerTargetFinder.gunReach = 250 / _loc1_;
               break;
            case 2:
               _sound = ScrapAttackAudio.TAZER_BUZZING_02;
               this._damagePerFrame = 1;
               this._tazerTargetFinder.gunReach = 400 / _loc1_;
               break;
            case 3:
               _sound = ScrapAttackAudio.TAZER_BUZZING_03;
               this._damagePerFrame = 1.3;
               this._tazerTargetFinder.gunReach = 575 / _loc1_;
               break;
            case 4:
               _sound = ScrapAttackAudio.TAZER_BUZZING_04;
               this._damagePerFrame = 1.8;
               this._tazerTargetFinder.gunReach = 750 / _loc1_;
         }
      }
   }
}

