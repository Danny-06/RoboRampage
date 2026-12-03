package com.miniclip.scrapattack.gadgets
{
   import Box2D.Dynamics.b2FilterData;
   import com.miniclip.box2dgame.actors.CharacterActor;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.events.SoundMessage;
   import com.miniclip.box2dgame.events.TextMessage;
   import com.miniclip.scrapattack.awards.AwardsManager;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import com.miniclip.scrapattack.utils.BulletInfo;
   import com.miniclip.scrapattack.utils.CategoryBits;
   import flash.geom.Point;
   
   public class Flamethrower extends UpgradeableGun
   {
      
      private var _lifespanForCurrLevel:Number;
      
      private var _damagePointsForCurrLevel:Number;
      
      public function Flamethrower(param1:CharacterActor)
      {
         super(param1);
         _symbolID = "Flamethrower";
         reloadTime = 9;
         ammunitionSpeed = 4;
         automaticRepetition = true;
         length = 2.2;
         ammunition = -1;
         position = new Point(-0.726,-2.14);
         this._lifespanForCurrLevel = 1;
         this._damagePointsForCurrLevel = 5;
         errorRate = 0.5;
         _sound = ScrapAttackAudio.FLAMETHROWER_01;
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
               _ammunitionByLevel[2] = 85;
               _maxAmmo = _ammunitionByLevel[2];
               _maxAmmunitionByLevel[2] = _maxAmmo;
               break;
            case 3:
               _ammunitionByLevel[3] = 85;
               _maxAmmo = _ammunitionByLevel[3];
               _maxAmmunitionByLevel[3] = _maxAmmo;
               break;
            case 4:
            case 5:
               _owner.world.requestMessage(new SoundMessage(SoundMessage.SOUND,0,ScrapAttackAudio.VOICE_FLAMETHROWER_ON_MAX));
               _ammunitionByLevel[4] = 85;
               _maxAmmo = _ammunitionByLevel[4];
               _maxAmmunitionByLevel[4] = _maxAmmo;
               _owner.world.giveAward(AwardsManager.AWARD_FLAMETHROWER_ON_MAX);
               _owner.world.requestMessage(new TextMessage(2,"FLAMETHROWER ON MAX!",""));
         }
         this.upgradeGunSettingsCurrLevel();
         return _loc2_;
      }
      
      override protected function upgradeGunSettingsCurrLevel() : void
      {
         _owner.world.requestSoundEffectStop(_sound);
         switch(_upgradeLevel)
         {
            case 1:
               _sound = ScrapAttackAudio.FLAMETHROWER_01;
               this._lifespanForCurrLevel = 1.5;
               this._damagePointsForCurrLevel = 5;
               ammunitionSpeed = 4;
               break;
            case 2:
               _sound = ScrapAttackAudio.FLAMETHROWER_02;
               this._lifespanForCurrLevel = 2.1;
               this._damagePointsForCurrLevel = 9;
               ammunitionSpeed = 4.5;
               break;
            case 3:
               _sound = ScrapAttackAudio.FLAMETHROWER_03;
               this._lifespanForCurrLevel = 2.7;
               this._damagePointsForCurrLevel = 11.5;
               ammunitionSpeed = 5;
               break;
            case 4:
               _sound = ScrapAttackAudio.FLAMETHROWER_04;
               this._lifespanForCurrLevel = 3.4;
               this._damagePointsForCurrLevel = 16;
               ammunitionSpeed = 6;
         }
      }
      
      override protected function getNewProjectile() : Projectile
      {
         var _loc1_:b2FilterData = new b2FilterData();
         _loc1_.categoryBits = CategoryBits.HERO_AMMO;
         _loc1_.maskBits = CategoryBits.ALL - CategoryBits.HERO - CategoryBits.HERO_AMMO - CategoryBits.ENEMY_AMMO;
         var _loc2_:Projectile = new FlamethrowerBullet(_owner.world,null,null,true,false,null,_loc1_,null,_upgradeLevel);
         _loc2_.lifeSpan = this._lifespanForCurrLevel;
         _loc2_.damagePoints = this._damagePointsForCurrLevel;
         _loc2_.symbolID = "FlamethrowerBulletLevel" + _upgradeLevel;
         return _loc2_;
      }
      
      override protected function perform() : Boolean
      {
         var _loc1_:Point = null;
         var _loc2_:Projectile = this.getNewProjectile();
         _loc2_.setPosition(this.bulletInfoCustom(length).position.clone());
         _loc1_ = bulletInfo.velocity;
         _loc2_.setLinearVelocity(_loc1_);
         _owner.world.addActor(_loc2_);
         _loc2_ = this.getNewProjectile();
         _loc2_.setPosition(this.bulletInfoCustom(length + 0.1).position.clone());
         _loc2_.setLinearVelocity(_loc1_);
         _loc2_.lifeSpan = 0.5;
         _loc2_.damagePoints = 5;
         _loc2_.symbolID = "";
         _owner.world.addActor(_loc2_);
         decreaseAmmo();
         return true;
      }
      
      private function bulletInfoCustom(param1:Number) : BulletInfo
      {
         var _loc2_:Point = null;
         var _loc3_:Number = NaN;
         var _loc4_:Number = NaN;
         var _loc5_:Number = NaN;
         var _loc6_:Number = NaN;
         var _loc7_:Point = null;
         var _loc8_:Point = null;
         var _loc9_:Point = null;
         if(!_bulletInfoIsCached)
         {
            _loc2_ = this.position.add(_owner.position);
            _loc3_ = errorRate;
            _loc4_ = _loc3_ * (Math.random() - 0.5);
            _loc5_ = _target.x + length * _loc3_ * (Math.random() - 0.5);
            _loc6_ = _target.y + length * _loc3_ * (Math.random() - 0.5);
            _loc7_ = new Point(_loc5_ - _loc2_.x,_loc6_ - _loc2_.y);
            _loc8_ = _loc7_.clone();
            _loc8_.normalize(param1);
            _loc8_ = _loc8_.add(_loc2_);
            _loc9_ = _loc7_.clone();
            _loc9_.normalize(ammunitionSpeed);
            _bulletInfo.position = _loc8_;
            _bulletInfo.velocity = _loc9_;
            _bulletInfo.pivot = _loc2_;
            _bulletInfoIsCached = true;
         }
         return _bulletInfo;
      }
      
      override public function switchToThisWeapon() : void
      {
         _owner.world.requestSoundEffect(ScrapAttackAudio.FLAMETHROWER_PREPARING);
      }
      
      override public function startShooting() : void
      {
         super.startShooting();
         _owner.world.requestSoundEffect(_sound);
      }
      
      override public function stopShooting() : void
      {
         super.stopShooting();
         _owner.world.requestSoundEffectStop(_sound);
      }
   }
}

