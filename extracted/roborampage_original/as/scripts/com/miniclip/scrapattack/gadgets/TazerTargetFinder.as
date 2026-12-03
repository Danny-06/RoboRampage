package com.miniclip.scrapattack.gadgets
{
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.actors.CharacterActor;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import flash.geom.Point;
   
   public class TazerTargetFinder
   {
      
      public static const MAX_RAYS:Number = 5;
      
      private var _owner:CharacterActor;
      
      private var _rays:Vector.<TazerRay>;
      
      private var _targets:Vector.<Actor>;
      
      private var _targetHitByRay:Vector.<Boolean>;
      
      private var _usedRays:Number = 0;
      
      private var _gunReach:Number;
      
      private var _tooCloseToMiss:Number;
      
      public function TazerTargetFinder(param1:CharacterActor, param2:Number = 30)
      {
         super();
         this._gunReach = 250 / param2;
         this._tooCloseToMiss = 150 / param2;
         this._owner = param1;
         this._rays = new Vector.<TazerRay>(MAX_RAYS);
      }
      
      private function getTargetsList() : void
      {
         var _loc3_:Actor = null;
         this._targets = new Vector.<Actor>();
         this._targetHitByRay = new Vector.<Boolean>();
         var _loc1_:uint = this._owner.world.actors.length;
         var _loc2_:int = 0;
         while(_loc2_ < _loc1_)
         {
            _loc3_ = this._owner.world.actors[_loc2_];
            if(_loc3_ is EnemyRobot)
            {
               this._targets.push(_loc3_);
               this._targetHitByRay.push(false);
            }
            _loc2_++;
         }
      }
      
      public function stepRays(param1:Point, param2:Point, param3:Number) : void
      {
         var _loc4_:Number = NaN;
         var _loc5_:Point = null;
         var _loc6_:uint = 0;
         if(this._usedRays >= 1)
         {
            if(this._rays[0].endTargetActor == null)
            {
               _loc4_ = Math.atan2(param2.y,param2.x);
               this._rays[0].rayRotation = _loc4_;
               this._rays[0].rayLength = this._gunReach;
            }
            else
            {
               _loc5_ = new Point(this._rays[0].endTargetActor.position.x + this._rays[0].endTargetActor.centerOffset.x - (this._owner.position.x + param1.x),this._rays[0].endTargetActor.position.y + this._rays[0].endTargetActor.centerOffset.y - (this._owner.position.y + param1.y));
               _loc4_ = Math.atan2(_loc5_.y,_loc5_.x);
               this._rays[0].rayLength = _loc5_.length;
               this._rays[0].rayRotation = _loc4_;
               this._rays[0].endTargetActor.world.damageActor(this._rays[0].endTargetActor,param3);
            }
            this._rays[0].startTargetOffset = param1;
            _loc6_ = 1;
            while(_loc6_ < this._usedRays)
            {
               _loc5_ = new Point(this._rays[_loc6_].endTargetActor.position.x + this._rays[_loc6_].endTargetActor.centerOffset.x - (this._rays[_loc6_].startTargetActor.position.x + this._rays[_loc6_].startTargetActor.centerOffset.x),this._rays[_loc6_].endTargetActor.position.y + this._rays[_loc6_].endTargetActor.centerOffset.y - (this._rays[_loc6_].startTargetActor.position.y + this._rays[_loc6_].startTargetActor.centerOffset.y));
               _loc4_ = Math.atan2(_loc5_.y,_loc5_.x);
               this._rays[_loc6_].rayLength = _loc5_.length;
               this._rays[_loc6_].rayRotation = _loc4_;
               this._rays[_loc6_].endTargetActor.world.damageActor(this._rays[_loc6_].endTargetActor,param3);
               _loc6_++;
            }
         }
      }
      
      public function updateTargets(param1:Point, param2:Point, param3:uint) : void
      {
         var _loc7_:Number = NaN;
         var _loc8_:Vector.<uint> = null;
         var _loc9_:Number = NaN;
         var _loc10_:uint = 0;
         var _loc11_:Number = NaN;
         this.getTargetsList();
         var _loc4_:Number = this._gunReach;
         var _loc5_:Number = this.getCloserTargetFacingGun(param1,param2);
         if(_loc5_ != -1)
         {
            this._usedRays = 0;
            if(this._rays[0] != null && this._rays[0].endTargetActor != this._targets[_loc5_])
            {
               this.resetAllRays();
            }
            _loc7_ = this.connectWithRay(this._owner,this._targets[_loc5_],param1,this._targets[_loc5_].centerOffset,0,0,param3);
            _loc4_ -= _loc7_;
            this._targetHitByRay[_loc5_] = true;
            _loc8_ = new Vector.<uint>();
            _loc9_ = this.getCloserTarget(_loc5_,_loc4_);
            while(_loc9_ != -1 && this._usedRays < MAX_RAYS && _loc4_ > 0)
            {
               _loc8_.push(_loc9_);
               _loc7_ = this.connectWithRay(this._targets[_loc5_],this._targets[_loc9_],this._targets[_loc5_].centerOffset,this._targets[_loc9_].centerOffset,0.2,0.1,param3);
               _loc4_ -= _loc7_;
               this._targetHitByRay[_loc9_] = true;
               _loc9_ = this.getCloserTarget(_loc5_,_loc4_);
            }
            _loc10_ = 0;
            while(_loc10_ < _loc8_.length)
            {
               if(this._usedRays >= MAX_RAYS - 1 || _loc4_ <= 0)
               {
                  break;
               }
               _loc11_ = this.getCloserTarget(_loc8_[_loc10_],_loc4_);
               while(_loc11_ != -1 && this._usedRays < MAX_RAYS && _loc4_ > 0)
               {
                  _loc7_ = this.connectWithRay(this._targets[_loc8_[_loc10_]],this._targets[_loc11_],this._targets[_loc8_[_loc10_]].centerOffset,this._targets[_loc11_].centerOffset,0.4,0.1,param3);
                  _loc4_ -= _loc7_;
                  this._targetHitByRay[_loc11_] = true;
                  _loc11_ = this.getCloserTarget(_loc8_[_loc10_],_loc4_);
               }
               _loc10_++;
            }
         }
         else
         {
            if(!(this._usedRays == 1 && this._rays[0].endTargetActor == null))
            {
               this.resetAllRays();
               this.fireOneRay(param1,param2,param3);
            }
            this._usedRays = 1;
         }
         var _loc6_:uint = this._usedRays;
         while(_loc6_ < MAX_RAYS)
         {
            this.removeRayActor(_loc6_);
            _loc6_++;
         }
      }
      
      private function removeRayActor(param1:uint) : void
      {
         if(this._rays[param1])
         {
            this._rays[param1].startTargetActor = null;
            this._rays[param1].endTargetActor = null;
            this._owner.world.removeActor(this._rays[param1]);
            this._rays[param1] = null;
         }
      }
      
      public function resetAllRays() : void
      {
         var _loc1_:uint = 0;
         while(_loc1_ < MAX_RAYS)
         {
            this.removeRayActor(_loc1_);
            _loc1_++;
         }
         this._usedRays = 0;
      }
      
      private function fireOneRay(param1:Point, param2:Point, param3:uint) : void
      {
         this.removeRayActor(0);
         this._rays[0] = new TazerRay(this._owner.world);
         this._rays[0].showLightningBallAtOrigin = true;
         this._rays[0].startTargetActor = this._owner;
         this._rays[0].endTargetActor = null;
         var _loc4_:Number = Math.atan2(param2.y,param2.x);
         this._rays[0].rayRotation = _loc4_;
         this._rays[0].rayLength = this._gunReach;
         this._rays[0].startTargetOffset = param1;
         this._rays[0].animateConnectionDelaySeconds = 0;
         this._rays[0].animateConnectionLengthSeconds = 0;
         this._rays[0].gunLevel = param3;
         this._owner.world.addActor(this._rays[0]);
         this._usedRays = 1;
      }
      
      private function connectWithRay(param1:Actor, param2:Actor, param3:Point, param4:Point, param5:Number, param6:Number = 0.3, param7:uint = 1) : Number
      {
         var _loc9_:Point = null;
         var _loc10_:Number = NaN;
         var _loc8_:uint = this._usedRays;
         if(this._rays[_loc8_] == null || this._rays[_loc8_].startTargetActor != param1 || this._rays[_loc8_].endTargetActor != param2)
         {
            this.removeRayActor(_loc8_);
            this._rays[_loc8_] = new TazerRay(this._owner.world);
            this._rays[_loc8_].startTargetActor = param1;
            this._rays[_loc8_].endTargetActor = param2;
            _loc9_ = new Point(param2.position.x + param4.x - (param1.position.x + param3.x),param2.position.y + param4.y - (param1.position.y + param3.y));
            _loc10_ = Math.atan2(_loc9_.y,_loc9_.x);
            this._rays[_loc8_].rayRotation = _loc10_;
            this._rays[_loc8_].rayLength = _loc9_.length;
            this._rays[_loc8_].startTargetOffset = param3.clone();
            this._rays[_loc8_].gunLevel = param7;
            this._rays[_loc8_].animateConnectionDelaySeconds = param5;
            this._rays[_loc8_].animateConnectionLengthSeconds = param6;
            if(param1 == this._owner)
            {
               this._rays[_loc8_].showLightningBallAtOrigin = true;
            }
            this._owner.world.addActor(this._rays[_loc8_]);
         }
         ++this._usedRays;
         return this._rays[_loc8_].rayLength;
      }
      
      private function getCloserTarget(param1:Number, param2:Number) : Number
      {
         var _loc7_:Point = null;
         var _loc3_:Number = -1;
         var _loc4_:Number = this._gunReach;
         var _loc5_:Actor = this._targets[param1];
         var _loc6_:uint = 0;
         while(_loc6_ < this._targets.length)
         {
            if(_loc6_ != param1 && this._targetHitByRay[_loc6_] == false)
            {
               _loc7_ = new Point(this._targets[_loc6_].position.x + this._targets[_loc6_].centerOffset.x - (_loc5_.position.x + _loc5_.centerOffset.x),this._targets[_loc6_].position.y + this._targets[_loc6_].centerOffset.y - (_loc5_.position.y + _loc5_.centerOffset.y));
               if(_loc7_.length <= param2)
               {
                  if(_loc7_.length <= _loc4_)
                  {
                     _loc4_ = _loc7_.length;
                     _loc3_ = _loc6_;
                  }
               }
            }
            _loc6_++;
         }
         return _loc3_;
      }
      
      private function getCloserTargetFacingGun(param1:Point, param2:Point) : Number
      {
         var _loc6_:Number = NaN;
         var _loc7_:Point = null;
         var _loc8_:Number = NaN;
         var _loc9_:Number = NaN;
         var _loc3_:Number = -1;
         var _loc4_:Number = this._gunReach;
         var _loc5_:uint = 0;
         while(_loc5_ < this._targets.length)
         {
            _loc6_ = Math.atan2(param2.y,param2.x);
            _loc7_ = new Point(this._targets[_loc5_].position.x + this._targets[_loc5_].centerOffset.x - (this._owner.position.x + param1.x),this._targets[_loc5_].position.y + this._targets[_loc5_].centerOffset.y - (this._owner.position.y + param1.y));
            _loc8_ = Math.atan2(_loc7_.y,_loc7_.x);
            _loc9_ = this.radAngleDifferenceAbs(_loc6_,_loc8_);
            if(_loc9_ < 0.3 && _loc7_.length <= this._gunReach || _loc7_.length <= this._tooCloseToMiss)
            {
               if(_loc7_.length <= _loc4_)
               {
                  _loc4_ = _loc7_.length;
                  _loc3_ = _loc5_;
               }
            }
            _loc5_++;
         }
         return _loc3_;
      }
      
      private function radAngleDifferenceAbs(param1:Number, param2:Number) : Number
      {
         var _loc3_:Number = Math.abs(param1 - param2);
         return Math.min(2 * Math.PI - _loc3_,_loc3_);
      }
      
      public function get gunReach() : Number
      {
         return this._gunReach;
      }
      
      public function set gunReach(param1:Number) : void
      {
         this._gunReach = param1;
      }
      
      public function get rays() : Vector.<TazerRay>
      {
         return this._rays;
      }
   }
}

