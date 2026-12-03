package com.miniclip.scrapattack.gadgets
{
   import Box2D.Common.Math.b2Vec2;
   import Box2D.Dynamics.b2FilterData;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.types.Material;
   import com.miniclip.box2dgame.utils.BodyUtils;
   import com.miniclip.scrapattack.actors.Explosion;
   import flash.events.Event;
   import flash.geom.Point;
   
   public class RocketFollowingMouse extends Rocket
   {
      
      public static const DESTROYED:String = "destroyed";
      
      public static const REACHED_MOUSE:String = "reachedMouse";
      
      public static const FOLLOWING_MOUSE_AGAIN:String = "followingMouseAgain";
      
      private var _target:Point;
      
      private var _velocityScalar:Number;
      
      private var _reachedMouse:Boolean;
      
      private var _allowedRotationPerFrame:Number;
      
      private var _miniMissile1:MiniMissileFollowingRocket;
      
      private var _miniMissile2:MiniMissileFollowingRocket;
      
      public function RocketFollowingMouse(param1:World, param2:Point = null, param3:Point = null, param4:Boolean = true, param5:Boolean = false, param6:Material = null, param7:b2FilterData = null, param8:Explosion = null, param9:Number = 0.06, param10:Boolean = false)
      {
         super(param1,param2,param3,param4,param5,param6,param7,param8);
         if(param3)
         {
            this._velocityScalar = param3.length;
         }
         else
         {
            this._velocityScalar = 1;
         }
         this._allowedRotationPerFrame = param9;
         this._reachedMouse = param10;
      }
      
      public static function radAngleDifference(param1:Number) : Number
      {
         var _loc2_:Number = param1;
         if(_loc2_ >= Math.PI)
         {
            _loc2_ -= 2 * Math.PI;
         }
         else if(_loc2_ < -Math.PI)
         {
            _loc2_ += 2 * Math.PI;
         }
         return _loc2_;
      }
      
      override public function step(param1:Number) : void
      {
         var _loc2_:BodyUtils = null;
         var _loc3_:b2Vec2 = null;
         var _loc4_:Point = null;
         var _loc5_:b2Vec2 = null;
         var _loc6_:Number = NaN;
         var _loc7_:Number = NaN;
         var _loc8_:Number = NaN;
         if(_lifeSpan > 0 && _elapsed > _lifeSpan)
         {
            this.onTerminate();
         }
         _elapsed += param1;
         _kinematicsIsCached = true;
         if(_bodies[0])
         {
            _loc2_ = new BodyUtils();
            _loc2_.compensateGravity(_bodies[0],param1);
            _loc3_ = _bodies[0].GetLinearVelocity();
            _loc4_ = new Point(this._target.x - position.x,this._target.y - position.y);
            if(this._reachedMouse)
            {
               _loc5_ = new b2Vec2(position.x + _loc3_.x * param1,position.y + _loc3_.y * param1);
               _kinematics.linearVelocity.x = _loc3_.x;
               _kinematics.linearVelocity.y = _loc3_.y;
               if(_loc4_.length > 2)
               {
                  this._reachedMouse = false;
                  dispatchEvent(new Event(FOLLOWING_MOUSE_AGAIN));
               }
            }
            else
            {
               _loc6_ = Math.atan2(_loc4_.y,_loc4_.x);
               _loc7_ = Math.atan2(_loc3_.y,_loc3_.x);
               _loc8_ = radAngleDifference(_loc6_ - _loc7_);
               if(_loc4_.length < 1)
               {
                  this._reachedMouse = true;
                  dispatchEvent(new Event(REACHED_MOUSE));
               }
               if(Math.abs(_loc8_) > this._allowedRotationPerFrame)
               {
                  if(_loc8_ > 0)
                  {
                     _loc7_ += this._allowedRotationPerFrame;
                  }
                  else
                  {
                     _loc7_ -= this._allowedRotationPerFrame;
                  }
                  _loc4_.x = Math.cos(_loc7_);
                  _loc4_.y = Math.sin(_loc7_);
                  _loc4_.normalize(this._velocityScalar);
                  _loc3_ = new b2Vec2(_loc4_.x,_loc4_.y);
               }
               else
               {
                  _loc4_.normalize(this._velocityScalar);
                  _loc3_ = new b2Vec2(_loc4_.x,_loc4_.y);
               }
               _loc5_ = new b2Vec2(position.x + _loc4_.x * param1,position.y + _loc4_.y * param1);
               _kinematics.angle = _loc6_ * 180 / Math.PI + 90;
            }
            _bodies[0].SetLinearVelocity(_loc3_);
            _bodies[0].SetPosition(_loc5_);
            _kinematics.linearVelocity.x = _loc3_.x;
            _kinematics.linearVelocity.y = _loc3_.y;
            _kinematics.position.x = _loc5_.x;
            _kinematics.position.y = _loc5_.y;
         }
      }
      
      override protected function onTerminate() : void
      {
         if(_exploded == false)
         {
            this.onExplode();
         }
         super.onTerminate();
      }
      
      override protected function onExplode() : void
      {
         dispatchEvent(new Event(DESTROYED));
         super.onExplode();
         if(this._miniMissile1)
         {
            this._miniMissile1.explodeAlongWithFollowed();
         }
         if(this._miniMissile2)
         {
            this._miniMissile2.explodeAlongWithFollowed();
         }
      }
      
      override public function setLinearVelocity(param1:Point) : void
      {
         super.setLinearVelocity(param1);
         this._velocityScalar = _initialVelocity.length;
      }
      
      public function set target(param1:Point) : void
      {
         this._target = param1;
      }
      
      public function set miniMissile1(param1:MiniMissileFollowingRocket) : void
      {
         this._miniMissile1 = param1;
      }
      
      public function set miniMissile2(param1:MiniMissileFollowingRocket) : void
      {
         this._miniMissile2 = param1;
      }
      
      public function get reachedMouse() : Boolean
      {
         return this._reachedMouse;
      }
   }
}

