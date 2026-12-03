package com.miniclip.scrapattack.gadgets
{
   import Box2D.Dynamics.b2FilterData;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.events.TextMessage;
   import com.miniclip.scrapattack.actors.robome.RoboMe;
   import com.miniclip.scrapattack.awards.AwardsManager;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import com.miniclip.scrapattack.utils.CategoryBits;
   import flash.display.MovieClip;
   import flash.geom.Point;
   
   public class MachineGun extends UpgradeableGun
   {
      
      private var _damagePoints:Number;
      
      public function MachineGun(param1:RoboMe, param2:MovieClip)
      {
         super(param1,param2);
         _nozzle.visible = false;
         _symbolID = "MachineGun";
         automaticRepetition = true;
         length = 2.376;
         ammunition = -1;
         position = new Point(-0.828,-1.75);
         _sound = ScrapAttackAudio.ROBO_ME_CHAIN_GUN_ROUND_01;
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
               _ammunitionByLevel[2] += 100;
               _maxAmmo = _ammunitionByLevel[2];
               _maxAmmunitionByLevel[2] = _maxAmmo;
               break;
            case 3:
               _ammunitionByLevel[3] += 120;
               _maxAmmo = _ammunitionByLevel[3];
               _maxAmmunitionByLevel[3] = _maxAmmo;
               break;
            case 4:
            case 5:
               _ammunitionByLevel[4] += 120;
               _maxAmmo = _ammunitionByLevel[4];
               _maxAmmunitionByLevel[4] = _maxAmmo;
               _owner.world.giveAward(AwardsManager.AWARD_MINIGUN_ON_MAX);
               _owner.world.requestMessage(new TextMessage(2,"MINIGUN ON MAX!",""));
         }
         this.upgradeGunSettingsCurrLevel();
         return _loc2_;
      }
      
      override protected function upgradeGunSettingsCurrLevel() : void
      {
         switch(_upgradeLevel)
         {
            case 1:
               this._damagePoints = 5;
               errorRate = 1;
               reloadTime = 7;
               ammunitionSpeed = 12;
               _sound = ScrapAttackAudio.ROBO_ME_CHAIN_GUN_ROUND_01;
               break;
            case 2:
               this._damagePoints = 7;
               errorRate = 1;
               reloadTime = 6;
               ammunitionSpeed = 12;
               _sound = ScrapAttackAudio.ROBO_ME_CHAIN_GUN_ROUND_02;
               break;
            case 3:
               this._damagePoints = 8;
               errorRate = 1;
               reloadTime = 5;
               ammunitionSpeed = 12;
               _sound = ScrapAttackAudio.ROBO_ME_CHAIN_GUN_ROUND_03;
               break;
            case 4:
               this._damagePoints = 10;
               errorRate = 1;
               reloadTime = 4;
               ammunitionSpeed = 12;
               _sound = ScrapAttackAudio.ROBO_ME_CHAIN_GUN_ROUND_04;
         }
      }
      
      override public function stopShooting() : void
      {
         super.stopShooting();
         if(_nozzle)
         {
            _nozzle.visible = false;
         }
      }
      
      override protected function getNewProjectile() : Projectile
      {
         var _loc1_:b2FilterData = new b2FilterData();
         _loc1_.categoryBits = CategoryBits.HERO_AMMO;
         _loc1_.maskBits = CategoryBits.ALL - CategoryBits.HERO - CategoryBits.HERO_AMMO - CategoryBits.ENEMY_AMMO;
         var _loc2_:Projectile = new Bullet(_owner.world,null,null,true,false,null,_loc1_);
         _loc2_.damagePoints = this._damagePoints;
         _loc2_.symbolID = "MachineGunBulletLevel" + _upgradeLevel;
         return _loc2_;
      }
      
      override protected function fire() : void
      {
         super.fire();
         this.fireInvisibleBullet();
         _nozzle.visible = true;
      }
      
      protected function fireInvisibleBullet() : void
      {
         var _loc1_:Projectile = this.getNewProjectile();
         var _loc2_:Point = new Point();
         _loc2_.x = (bulletInfo.position.x + bulletInfo.pivot.x) / 2;
         _loc2_.y = (bulletInfo.position.y + bulletInfo.pivot.y) / 2;
         _loc1_.setPosition(_loc2_);
         _loc1_.setLinearVelocity(new Point(0,0));
         _loc1_.lifeSpan = 1;
         _loc1_.symbolID = "";
         _owner.world.addActor(_loc1_);
      }
      
      override public function switchToThisWeapon() : void
      {
         _owner.world.requestSoundEffect(ScrapAttackAudio.ROBO_ME_CHAIN_GUN_PREPARING);
      }
   }
}

