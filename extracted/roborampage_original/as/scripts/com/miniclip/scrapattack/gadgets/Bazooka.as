package com.miniclip.scrapattack.gadgets
{
   import Box2D.Dynamics.b2FilterData;
   import com.miniclip.box2dgame.actors.CharacterActor;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.events.TextMessage;
   import com.miniclip.scrapattack.actors.Explosion;
   import com.miniclip.scrapattack.actors.robome.RoboMe;
   import com.miniclip.scrapattack.awards.AwardsManager;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import com.miniclip.scrapattack.utils.CategoryBits;
   import com.miniclip.scrapattack.utils.Materials;
   import flash.display.MovieClip;
   import flash.events.Event;
   import flash.geom.Point;
   
   public class Bazooka extends UpgradeableGun
   {
      
      private var _currentRocket:RocketFollowingMouse;
      
      private var _activeRockets:Vector.<RocketFollowingMouse>;
      
      private var _allowedRotationPerFrameAtMaxSpeed:Number;
      
      private var _damagePoints:Number;
      
      private var _aimCursor:BazookaAimCursor;
      
      public function Bazooka(param1:CharacterActor, param2:MovieClip, param3:BazookaAimCursor)
      {
         this._aimCursor = param3;
         super(param1,param2);
         _symbolID = "Bazooka";
         automaticRepetition = true;
         reloadTime = 75;
         ammunitionSpeed = 5;
         length = 1.7;
         ammunition = -1;
         position = new Point(-0.55,-3.4);
         _sound = ScrapAttackAudio.BAZOOKA_MISSILE_FIRED_01;
         this._activeRockets = new Vector.<RocketFollowingMouse>();
      }
      
      override protected function getNewProjectile() : Projectile
      {
         var _loc1_:Point = _target.subtract(bulletInfo.pivot);
         var _loc2_:Boolean = false;
         var _loc3_:Boolean = true;
         var _loc4_:b2FilterData = new b2FilterData();
         _loc4_.categoryBits = CategoryBits.HERO_AMMO;
         _loc4_.maskBits = CategoryBits.ALL - CategoryBits.HERO - CategoryBits.HERO_AMMO - CategoryBits.ENEMY_AMMO;
         var _loc5_:Array = [0,30,45,55,70];
         var _loc6_:Number = Number(_loc5_[_upgradeLevel]);
         var _loc7_:Number = 1 + (_upgradeLevel - 1) / 3;
         var _loc8_:Explosion = new Explosion(_owner.world,null,_loc7_,_loc6_,_owner);
         this._currentRocket = new RocketFollowingMouse(_owner.world,null,null,_loc3_,false,Materials.ROCKET,_loc4_,_loc8_,this._allowedRotationPerFrameAtMaxSpeed,_loc2_);
         this._currentRocket.symbolID = "RocketLevel" + _upgradeLevel;
         this._currentRocket.target = _target.clone();
         this._currentRocket.lifeSpan = 10;
         this._currentRocket.damagePoints = this._damagePoints;
         this._currentRocket.addEventListener(RocketFollowingMouse.DESTROYED,this.handleRocketFollowingMouseDestroyed,false,0,true);
         this._currentRocket.addEventListener(RocketFollowingMouse.REACHED_MOUSE,this.handleRocketReachedMouse,false,0,true);
         this._currentRocket.addEventListener(RocketFollowingMouse.FOLLOWING_MOUSE_AGAIN,this.handleRocketFollowingMouseAgain,false,0,true);
         if(this._aimCursor)
         {
            this._aimCursor.currentRocket = this._currentRocket;
         }
         this._activeRockets.push(this._currentRocket);
         return this._currentRocket;
      }
      
      private function handleRocketFollowingMouseAgain(param1:Event) : void
      {
         this._currentRocket.addEventListener(RocketFollowingMouse.REACHED_MOUSE,this.handleRocketReachedMouse,false,0,true);
         if(this._aimCursor)
         {
            this._aimCursor.currentRocket = this._currentRocket;
         }
      }
      
      private function handleRocketReachedMouse(param1:Event) : void
      {
         this._currentRocket.removeEventListener(RocketFollowingMouse.REACHED_MOUSE,this.handleRocketReachedMouse);
         if(this._aimCursor)
         {
            this._aimCursor.currentRocket = null;
         }
      }
      
      private function handleRocketFollowingMouseDestroyed(param1:Event) : void
      {
         this._currentRocket.removeEventListener(RocketFollowingMouse.DESTROYED,this.handleRocketFollowingMouseDestroyed);
         this._currentRocket.removeEventListener(RocketFollowingMouse.REACHED_MOUSE,this.handleRocketReachedMouse);
         this._currentRocket.removeEventListener(RocketFollowingMouse.FOLLOWING_MOUSE_AGAIN,this.handleRocketFollowingMouseAgain);
         var _loc2_:int = this._activeRockets.indexOf(this._currentRocket);
         if(_loc2_ != -1)
         {
            this._activeRockets.splice(_loc2_,1);
         }
         if(this._aimCursor)
         {
            this._aimCursor.currentRocket = null;
         }
      }
      
      override public function switchToAnotherWeapon() : void
      {
         super.switchToAnotherWeapon();
         this._activeRockets.splice(0,this._activeRockets.length);
         this.destroyAimCursor();
      }
      
      override public function switchToThisWeapon() : void
      {
         this.createAimCursor();
         _owner.world.requestSoundEffect(ScrapAttackAudio.BAZOOKA_PREPARING);
      }
      
      override protected function onStep() : void
      {
         var _loc1_:RocketFollowingMouse = null;
         super.onStep();
         this.updateAimCuror();
         for each(_loc1_ in this._activeRockets)
         {
            _loc1_.target = _target;
         }
      }
      
      private function updateAimCuror() : void
      {
         if(this._aimCursor)
         {
            this._aimCursor.target = _target;
            if(_ready || _cnt >= _reloadTime)
            {
               this._aimCursor.reloadTimePercent = 100;
            }
            else
            {
               this._aimCursor.reloadTimePercent = Math.round(_cnt / _reloadTime * 100);
            }
            this._aimCursor.step(0);
         }
      }
      
      private function createAimCursor() : void
      {
         if((_owner as RoboMe).weapon == this)
         {
            this.updateAimCuror();
            _owner.world.addActor(this._aimCursor);
         }
      }
      
      private function destroyAimCursor() : void
      {
         if(this._aimCursor)
         {
            _owner.world.removeActor(this._aimCursor);
         }
      }
      
      protected function getMiniMissileFollowingRocket(param1:Projectile, param2:Number = 0, param3:Number = 1, param4:Boolean = true) : MiniMissileFollowingRocket
      {
         var _loc5_:Boolean = true;
         var _loc6_:b2FilterData = new b2FilterData();
         _loc6_.categoryBits = CategoryBits.HERO_AMMO;
         _loc6_.maskBits = CategoryBits.ALL - CategoryBits.HERO - CategoryBits.HERO_AMMO - CategoryBits.ENEMY_AMMO;
         var _loc7_:MiniMissileFollowingRocket = new MiniMissileFollowingRocket(_owner.world,param1.position,null,_loc5_,false,Materials.ROCKET,_loc6_,null,param2,param3,param1,param4);
         _loc7_.symbolID = "MiniMissile";
         _loc7_.lifeSpan = 10;
         _loc7_.damagePoints = 10;
         return _loc7_;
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
               _ammunitionByLevel[2] += 5;
               _maxAmmo = _ammunitionByLevel[2];
               _maxAmmunitionByLevel[2] = _maxAmmo;
               break;
            case 3:
               _ammunitionByLevel[3] += 5;
               _maxAmmo = _ammunitionByLevel[3];
               _maxAmmunitionByLevel[3] = _maxAmmo;
               break;
            case 4:
            case 5:
               _ammunitionByLevel[4] += 5;
               _maxAmmo = _ammunitionByLevel[4];
               _maxAmmunitionByLevel[4] = _maxAmmo;
               _owner.world.giveAward(AwardsManager.AWARD_BAZOOKA_ON_MAX);
               _owner.world.requestMessage(new TextMessage(2,"BAZOOKA ON MAX!",""));
         }
         this.upgradeGunSettingsCurrLevel();
         return _loc2_;
      }
      
      override protected function upgradeGunSettingsCurrLevel() : void
      {
         switch(_upgradeLevel)
         {
            case 1:
               _sound = ScrapAttackAudio.BAZOOKA_MISSILE_FIRED_01;
               ammunitionSpeed = 5;
               this._allowedRotationPerFrameAtMaxSpeed = 0.06;
               this._damagePoints = 10;
               break;
            case 2:
               _sound = ScrapAttackAudio.BAZOOKA_MISSILE_FIRED_02;
               ammunitionSpeed = 5;
               this._allowedRotationPerFrameAtMaxSpeed = 0.06;
               this._damagePoints = 15;
               break;
            case 3:
               _sound = ScrapAttackAudio.BAZOOKA_MISSILE_FIRED_03;
               ammunitionSpeed = 5;
               this._allowedRotationPerFrameAtMaxSpeed = 0.03;
               this._damagePoints = 20;
               break;
            case 4:
               _sound = ScrapAttackAudio.BAZOOKA_MISSILE_FIRED_04;
               ammunitionSpeed = 5;
               this._allowedRotationPerFrameAtMaxSpeed = 0.03;
               this._damagePoints = 25;
         }
      }
      
      override protected function fire() : void
      {
         var _loc2_:Boolean = false;
         var _loc3_:Number = NaN;
         var _loc4_:MiniMissileFollowingRocket = null;
         var _loc5_:MiniMissileFollowingRocket = null;
         var _loc1_:Projectile = this.getNewProjectile();
         _loc1_.setPosition(bulletInfo.position);
         _loc1_.setLinearVelocity(bulletInfo.velocity);
         _owner.world.addActor(_loc1_);
         if(_upgradeLevel > 2)
         {
            _loc2_ = _upgradeLevel == 4 ? true : false;
            _loc3_ = 2;
            _loc4_ = this.getMiniMissileFollowingRocket(_loc1_,0,_loc3_,_loc2_);
            _loc5_ = this.getMiniMissileFollowingRocket(_loc1_,Math.PI,_loc3_,_loc2_);
            _owner.world.addActor(_loc4_);
            _owner.world.addActor(_loc5_);
            this._currentRocket.miniMissile1 = _loc4_;
            this._currentRocket.miniMissile2 = _loc5_;
         }
         _owner.world.requestSoundEffect(_sound);
         _nozzle.visible = true;
         _nozzle.gotoAndPlay(0);
      }
   }
}

