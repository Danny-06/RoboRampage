package com.miniclip.scrapattack.gadgets
{
   import com.miniclip.box2dgame.actors.CharacterActor;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.gadgets.BaseWeapon;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import com.miniclip.scrapattack.utils.BulletInfo;
   import flash.display.MovieClip;
   import flash.geom.Point;
   
   public class Gun extends BaseWeapon
   {
      
      protected var _projectilePrototype:Projectile;
      
      protected var _symbolID:String = "";
      
      protected var _angle:Number = 0;
      
      protected var _bulletInfo:BulletInfo = new BulletInfo();
      
      protected var _bulletInfoIsCached:Boolean = false;
      
      public var errorRate:Number = 0.1;
      
      protected var _sound:String;
      
      protected var _nozzle:MovieClip;
      
      public function Gun(param1:CharacterActor, param2:MovieClip = null)
      {
         this._nozzle = param2;
         super(param1);
         this._sound = ScrapAttackAudio.ENEMY_CHAIN_GUN_ROUND;
      }
      
      override protected function onStep() : void
      {
         this._bulletInfoIsCached = false;
      }
      
      override protected function perform() : Boolean
      {
         this.fire();
         this.decreaseAmmo();
         return true;
      }
      
      protected function decreaseAmmo() : void
      {
         if(ammunition != -1)
         {
            var _loc2_:Number = ammunition - 1;
            ammunition = _loc2_;
         }
      }
      
      protected function fire() : void
      {
         var _loc1_:Projectile = this.getNewProjectile();
         _loc1_.setPosition(this.bulletInfo.position);
         _loc1_.setLinearVelocity(this.bulletInfo.velocity);
         _owner.world.addActor(_loc1_);
         _owner.world.requestSoundEffect(this._sound);
      }
      
      protected function rotateBulletSpeedVector(param1:Point, param2:Number) : Point
      {
         var _loc3_:Number = param2 * (Math.PI / 180);
         var _loc4_:Number = param1.x * Math.cos(_loc3_) - param1.y * Math.sin(_loc3_);
         var _loc5_:Number = param1.x * Math.sin(_loc3_) + param1.y * Math.cos(_loc3_);
         return new Point(_loc4_,_loc5_);
      }
      
      override protected function getNewProjectile() : Projectile
      {
         return this._projectilePrototype.clone();
      }
      
      public function get projectilePrototype() : Projectile
      {
         return this._projectilePrototype;
      }
      
      public function set projectilePrototype(param1:Projectile) : void
      {
         this._projectilePrototype = param1;
      }
      
      public function get symbolID() : String
      {
         return this._symbolID;
      }
      
      public function get angle() : Number
      {
         return this._angle;
      }
      
      public function set angle(param1:Number) : void
      {
         this._angle = param1;
         this._angle %= Math.PI * 2;
      }
      
      public function get bulletInfo() : BulletInfo
      {
         var _loc1_:Point = null;
         var _loc2_:Point = null;
         var _loc3_:Point = null;
         var _loc4_:Point = null;
         if(!this._bulletInfoIsCached)
         {
            _loc1_ = this.position.add(_owner.position);
            _loc2_ = new Point(_target.x - _loc1_.x,_target.y - _loc1_.y);
            _loc3_ = _loc2_.clone();
            _loc3_.normalize(length);
            _loc3_ = _loc3_.add(_loc1_);
            _loc4_ = _loc2_.clone();
            _loc4_.normalize(ammunitionSpeed);
            _loc4_.x += 0.1 * ammunitionSpeed * (Math.random() - 0.5) * this.errorRate;
            _loc4_.y += 0.1 * ammunitionSpeed * (Math.random() - 0.5) * this.errorRate;
            this._bulletInfo.position = _loc3_;
            this._bulletInfo.velocity = _loc4_;
            this._bulletInfo.pivot = _loc1_;
            this._bulletInfoIsCached = true;
         }
         return this._bulletInfo;
      }
      
      public function get nozzle() : MovieClip
      {
         return this._nozzle;
      }
   }
}

