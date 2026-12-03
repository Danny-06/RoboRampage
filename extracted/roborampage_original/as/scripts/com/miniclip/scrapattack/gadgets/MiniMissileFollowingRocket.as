package com.miniclip.scrapattack.gadgets
{
   import Box2D.Common.Math.b2Vec2;
   import Box2D.Dynamics.b2FilterData;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.types.Material;
   import com.miniclip.scrapattack.actors.Explosion;
   import flash.geom.Point;
   
   public class MiniMissileFollowingRocket extends Rocket
   {
      
      private var _currPosInWave:Number;
      
      private var _separationFromMissile:Number = 0.2;
      
      private var _initialAngle:Number;
      
      private var _velocityScalar:Number;
      
      private var _posInWaveIncrement:Number;
      
      private var _actorToFollow:Projectile;
      
      private var _explosionAlreadyTriggered:Boolean = false;
      
      private var _rotateInHelixMovement:Boolean;
      
      public function MiniMissileFollowingRocket(param1:World, param2:Point = null, param3:Point = null, param4:Boolean = true, param5:Boolean = false, param6:Material = null, param7:b2FilterData = null, param8:Explosion = null, param9:Number = 0, param10:Number = 0.1, param11:Projectile = null, param12:Boolean = true)
      {
         this._actorToFollow = param11;
         super(param1,param2,param3,param4,param5,param6,param7);
         this._currPosInWave = param9;
         this._initialAngle = Math.atan2(_initialVelocity.y,_initialVelocity.x);
         if(param3)
         {
            this._velocityScalar = param3.length / 40;
         }
         else
         {
            this._velocityScalar = 1;
         }
         this._posInWaveIncrement = 0.05;
         this._separationFromMissile = param10;
         this._rotateInHelixMovement = param12;
      }
      
      override public function step(param1:Number) : void
      {
         var _loc2_:Number = NaN;
         var _loc3_:Number = NaN;
         var _loc4_:Number = NaN;
         var _loc5_:Number = NaN;
         var _loc6_:Point = null;
         var _loc7_:b2Vec2 = null;
         var _loc8_:Number = NaN;
         var _loc9_:Number = NaN;
         var _loc10_:Number = NaN;
         var _loc11_:Number = NaN;
         var _loc12_:Number = NaN;
         if(_lifeSpan > 0 && _elapsed > _lifeSpan)
         {
            onTerminate();
         }
         _elapsed += param1;
         _kinematicsIsCached = true;
         if(_bodies[0])
         {
            _loc2_ = Math.atan2(this._actorToFollow.linearVelocity.y,this._actorToFollow.linearVelocity.x);
            _loc3_ = _loc2_ - Math.PI / 2;
            _loc4_ = Math.sin(_loc3_);
            _loc5_ = Math.cos(_loc3_);
            _loc6_ = new Point(_loc5_,_loc4_);
            _loc6_.normalize(Math.sin(this._currPosInWave) * this._separationFromMissile);
            _loc7_ = new b2Vec2(this._actorToFollow.position.x + _loc6_.x,this._actorToFollow.position.y + _loc6_.y);
            _bodies[0].SetPosition(_loc7_);
            _kinematics.position.x = _loc7_.x;
            _kinematics.position.y = _loc7_.y;
            if(this._rotateInHelixMovement)
            {
               _loc9_ = Math.sin(this._currPosInWave - Math.PI / 2) / 4;
               _loc10_ = _loc2_ + _loc9_;
               _loc11_ = Math.sin(_loc10_);
               _loc12_ = Math.cos(_loc10_);
               _kinematics.linearVelocity.x = _loc12_;
               _kinematics.linearVelocity.y = _loc11_;
            }
            else
            {
               _kinematics.linearVelocity.x = this._actorToFollow.linearVelocity.x;
               _kinematics.linearVelocity.y = this._actorToFollow.linearVelocity.y;
            }
            _loc8_ = 30;
            if(this._velocityScalar < _loc8_)
            {
               this._velocityScalar *= 1.04;
               this._posInWaveIncrement *= 1.01;
            }
            this._currPosInWave += this._posInWaveIncrement;
         }
      }
      
      public function explodeAlongWithFollowed() : void
      {
         this.onExplode();
         super.onTerminate();
      }
      
      override protected function onExplode() : void
      {
         if(this._explosionAlreadyTriggered == false)
         {
            this._explosionAlreadyTriggered = true;
            super.onExplode();
         }
      }
   }
}

