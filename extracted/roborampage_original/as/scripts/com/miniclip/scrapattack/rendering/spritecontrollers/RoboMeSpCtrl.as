package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import assets.DefaultYome;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.rendering.Renderer;
   import com.miniclip.scrapattack.GlobalSettings;
   import com.miniclip.scrapattack.actors.robome.RoboMe;
   import com.miniclip.scrapattack.actors.robome.states.Ducking;
   import com.miniclip.scrapattack.actors.robome.states.Jumping;
   import com.miniclip.scrapattack.gadgets.Bazooka;
   import com.miniclip.scrapattack.gadgets.MachineGun;
   import com.miniclip.scrapattack.particles.ShellEjectEmitter;
   import com.miniclip.scrapattack.particles.SmokeEmitter;
   import flash.display.Bitmap;
   import flash.display.BitmapData;
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.geom.ColorTransform;
   import flash.geom.Matrix;
   import flash.geom.Point;
   
   public class RoboMeSpCtrl extends RobotSpCtrl
   {
      
      private var _weaponContainer:Sprite;
      
      private var _weaponNozzleContainer:Sprite;
      
      private var _legsContainer:Sprite;
      
      private var _jetStream:MovieClip;
      
      private var _legsStandCentral:MovieClip;
      
      private var _legsWalkCycle:MovieClip;
      
      private var _legsHanging:MovieClip;
      
      private var _legsJumping:MovieClip;
      
      private var _currentWeaponClassName:String = "";
      
      private var _playheadDir:int = 0;
      
      private var _standingTmr:int = 0;
      
      private var _vOffset:Array = [0,0.25,0.5,0.25,-0.75,-2.25,-2.75,-2.5,-1.25,0.25,1.75,3,3.75,3,1.75,0,-1.5,-2.75,-3,-2.5,-1.5,-0.75,-0.5,-0.25];
      
      private var _standingTimeOut:int = 30;
      
      private var _weaponTrMatrix:Matrix = new Matrix();
      
      private var _legsDucking:MovieClip;
      
      private var _upperBodySprite:Sprite;
      
      private var _lowerBodySprite:Sprite;
      
      private var _smokeEmitters:Vector.<SmokeEmitter> = new Vector.<SmokeEmitter>();
      
      private var _smokeEmitterPositions:Vector.<Point> = new Vector.<Point>();
      
      private var _shellEmitter:ShellEjectEmitter;
      
      private var _legsLayer:DisplayObjectContainer;
      
      private var _playerAvatar:Bitmap;
      
      public function RoboMeSpCtrl(param1:Renderer, param2:DisplayObjectContainer, param3:DisplayObjectContainer, param4:Number, param5:Actor = null, param6:* = null, param7:BitmapData = null)
      {
         this._legsLayer = param3;
         this._weaponTrMatrix.translate(-128,-202);
         if(param7)
         {
            this._playerAvatar = new Bitmap(param7);
         }
         super(param1,param2,param4,param5,param6);
      }
      
      override public function update() : void
      {
         var _loc2_:Number = NaN;
         var _loc3_:MovieClip = null;
         var _loc4_:String = null;
         var _loc5_:int = 0;
         var _loc6_:MovieClip = null;
         var _loc7_:Number = NaN;
         var _loc8_:Number = NaN;
         var _loc9_:int = 0;
         var _loc10_:int = 0;
         var _loc11_:int = 0;
         var _loc12_:int = 0;
         var _loc13_:Sprite = null;
         var _loc14_:MovieClip = null;
         var _loc15_:SmokeEmitter = null;
         var _loc16_:Point = null;
         var _loc17_:Number = NaN;
         this._upperBodySprite.x = actor.position.x * _scale;
         this._upperBodySprite.y = actor.position.y * _scale;
         this._upperBodySprite.rotation = actor.angle * 180 / Math.PI;
         this._lowerBodySprite.x = actor.position.x * _scale;
         this._lowerBodySprite.y = actor.position.y * _scale;
         this._lowerBodySprite.rotation = actor.angle * 180 / Math.PI;
         var _loc1_:RoboMe = actor as RoboMe;
         if(_gfxInited)
         {
            _loc2_ = -_loc1_.weapon.angle * 180 / Math.PI;
            if(_loc2_ < 0)
            {
               _loc2_ = 360 + _loc2_;
            }
            _loc3_ = this._legsWalkCycle;
            if(Math.abs(_loc1_.motorSpeed) < 0.3)
            {
               if(this._playheadDir != 0)
               {
                  this._playheadDir = 0;
               }
               ++this._standingTmr;
               if(this._standingTmr > this._standingTimeOut)
               {
                  this._playheadDir = 0;
                  if(_loc3_.currentFrame != 1 && _loc3_.currentFrame != _loc3_.totalFrames)
                  {
                     this._playheadDir = _loc3_.currentFrame > _loc3_.totalFrames / 2 ? 1 : -1;
                  }
               }
            }
            else
            {
               this._standingTmr = 0;
               this._playheadDir = _loc1_.motorSpeed > 0 ? -1 : 1;
            }
            this._jetStream.visible = false;
            if(_loc1_.jetpack.burning)
            {
               this._jetStream.visible = true;
               _loc3_ = this._legsHanging;
            }
            else if(_loc1_.currentState is Jumping)
            {
               _loc3_ = this._legsHanging;
            }
            if(_loc1_.currentState is Ducking)
            {
               _loc3_ = this._legsDucking;
            }
            if(this._legsContainer.getChildAt(0) != _loc3_)
            {
               this._legsContainer.removeChildAt(0);
               this._legsContainer.addChild(_loc3_);
               _loc3_.gotoAndStop(1);
            }
            else if(_loc3_ == this._legsWalkCycle)
            {
               _loc12_ = _loc3_.currentFrame + this._playheadDir;
               if(_loc12_ == 0)
               {
                  _loc12_ = _loc3_.totalFrames;
               }
               if(_loc12_ < 0)
               {
                  _loc12_ = _loc3_.totalFrames + _loc12_;
               }
               if(_loc12_ > _loc3_.totalFrames)
               {
                  _loc12_ -= _loc3_.totalFrames;
               }
               _loc3_.gotoAndStop(_loc12_);
            }
            _loc4_ = this.getWeaponClassName();
            if(this._currentWeaponClassName != _loc4_)
            {
               this._currentWeaponClassName = _loc4_;
               _loc13_ = getSymbolInstance(_loc4_) as MovieClip;
               _loc14_ = _loc13_.getChildByName("yome") as MovieClip;
               if(_loc14_)
               {
                  if(!this._playerAvatar)
                  {
                     this._playerAvatar = new Bitmap(new DefaultYome(30,30));
                  }
                  this._playerAvatar.x = this._playerAvatar.y = -15;
                  _loc14_.addChild(this._playerAvatar);
               }
               if(_loc13_ is MovieClip)
               {
                  (_loc13_ as MovieClip).stop();
               }
               if(this._weaponContainer.numChildren > 0)
               {
                  this._weaponContainer.removeChildAt(0);
               }
               this._weaponContainer.addChild(_loc13_);
               if(this._weaponNozzleContainer.numChildren > 0)
               {
                  this._weaponNozzleContainer.removeChildAt(0);
               }
               if(_loc1_.weapon.nozzle != null)
               {
                  this._weaponNozzleContainer.addChild(_loc1_.weapon.nozzle);
               }
            }
            _loc5_ = Math.floor(_loc2_ / 5);
            _loc6_ = this._weaponContainer.getChildAt(0) as MovieClip;
            _loc6_.gotoAndStop(_loc5_ + 1);
            _loc7_ = 0;
            _loc7_ = _loc3_ == this._legsWalkCycle ? Number(this._vOffset[_loc3_.currentFrame - 1]) : 0;
            this._weaponContainer.y = this._weaponTrMatrix.ty + _loc7_;
            if(_loc3_ == this._legsHanging)
            {
               _loc3_.rotation = actor.linearVelocity.x * 3;
               this._jetStream.rotation = _loc3_.rotation;
            }
            drawHit();
            _loc8_ = 1 - _loc1_.health / GlobalSettings.roboMeDefaultHealth;
            _loc9_ = 0;
            if(_loc8_ >= 0.5)
            {
               _loc9_ = Math.round((_loc8_ - 0.5) * 8);
            }
            _loc10_ = int(this._smokeEmitters.length);
            _loc11_ = 0;
            while(_loc11_ < _loc10_)
            {
               _loc15_ = this._smokeEmitters[_loc11_];
               if(_loc11_ < _loc9_)
               {
                  _loc15_.setActive(true);
                  _loc15_.x = dspObj.x + this._smokeEmitterPositions[_loc11_].x;
                  _loc15_.y = dspObj.y + this._smokeEmitterPositions[_loc11_].y;
                  _loc15_.setStrength((_loc8_ - 0.5) * 2 - _loc11_ * 0.05);
               }
               else
               {
                  _loc15_.setActive(false);
               }
               _loc11_++;
            }
            if(_loc1_.weapon.nozzle != null)
            {
               _loc16_ = _loc1_.weapon.position.clone();
               _loc17_ = -0.05 + Math.random() * 0.1;
               _loc16_.x += Math.cos(_loc1_.weapon.angle + _loc17_) * _loc1_.weapon.length;
               _loc16_.y += Math.sin(_loc1_.weapon.angle + _loc17_) * _loc1_.weapon.length;
               _loc16_.x *= _scale;
               _loc16_.y *= _scale;
               this._weaponNozzleContainer.x = _loc16_.x;
               this._weaponNozzleContainer.y = _loc16_.y;
               this._weaponNozzleContainer.rotation = -_loc2_;
            }
            if(!(_loc1_.weapon is Bazooka))
            {
               if(_loc1_.weapon is MachineGun)
               {
                  if(_loc1_.weapon.inUse)
                  {
                     this._shellEmitter.setVelocity(new Point(-2,0));
                     this._shellEmitter.x = dspObj.x + _loc16_.x;
                     this._shellEmitter.y = dspObj.y + _loc16_.y;
                     this._shellEmitter.setActive(true);
                  }
                  else
                  {
                     this._shellEmitter.setActive(false);
                  }
               }
            }
         }
      }
      
      override protected function initTinter() : void
      {
         var _loc1_:Number = 0.6;
         var _loc2_:Vector.<DisplayObject> = new Vector.<DisplayObject>();
         _loc2_.push(this._upperBodySprite);
         _loc2_.push(this._lowerBodySprite);
         _tinter = new Tinter(new ColorTransform(1 - _loc1_,1 - _loc1_,1 - _loc1_,1,255 * _loc1_,0,0,0),10,_loc2_);
      }
      
      private function getWeaponClassName() : String
      {
         var _loc1_:RoboMe = actor as RoboMe;
         return _loc1_.weapon.symbolID + "_" + 1 + "_A";
      }
      
      override protected function addToRenderer() : void
      {
         var _loc3_:SmokeEmitter = null;
         this._shellEmitter = new ShellEjectEmitter(_container);
         this._shellEmitter.setActive(false);
         emitterManager.addEmitter(this._shellEmitter);
         super.addToRenderer();
         this._legsLayer.addChild(this._lowerBodySprite);
         var _loc1_:Array = [new Point(-19,-50),new Point(-12,-44),new Point(12,-30),new Point(19,-20)];
         var _loc2_:int = 0;
         while(_loc2_ < 4)
         {
            _loc3_ = new SmokeEmitter(_loc2_ % 2 == 0 ? this._legsLayer : _container);
            this._smokeEmitters.push(_loc3_);
            this._smokeEmitterPositions.push(_loc1_[_loc2_] as Point);
            emitterManager.addEmitter(_loc3_);
            _loc2_++;
         }
      }
      
      override protected function removeFromRenderer() : void
      {
         super.removeFromRenderer();
         if(this._legsLayer.contains(this._lowerBodySprite))
         {
            this._legsLayer.removeChild(this._lowerBodySprite);
         }
         var _loc1_:int = 0;
         while(_loc1_ < 4)
         {
            emitterManager.removeEmitter(this._smokeEmitters[_loc1_]);
            _loc1_++;
         }
         emitterManager.removeEmitter(this._shellEmitter);
      }
      
      override protected function setDisplayObject(param1:DisplayObject) : void
      {
         if(!(param1 is Sprite))
         {
            return;
         }
         var _loc2_:Sprite = param1 as Sprite;
         this._legsStandCentral = _loc2_.getChildByName("legs_stand_central") as MovieClip;
         this._legsWalkCycle = _loc2_.getChildByName("legs_walk_cycle") as MovieClip;
         this._legsDucking = _loc2_.getChildByName("legs_ducking") as MovieClip;
         this._legsHanging = _loc2_.getChildByName("legs_hang_central") as MovieClip;
         this._legsJumping = _loc2_.getChildByName("legs_jump_central") as MovieClip;
         this._jetStream = _loc2_.getChildByName("jet_stream") as MovieClip;
         var _loc3_:Sprite = new Sprite();
         this._upperBodySprite = _loc3_;
         this._lowerBodySprite = new Sprite();
         super.setDisplayObject(_loc3_);
         if(!this._jetStream)
         {
            return;
         }
         this._jetStream.visible = false;
         this._weaponNozzleContainer = new Sprite();
         this._weaponNozzleContainer.transform.matrix = this._weaponTrMatrix;
         this._weaponContainer = new Sprite();
         this._weaponContainer.transform.matrix = this._weaponTrMatrix;
         this._legsContainer = new Sprite();
         this._legsContainer.addChild(this._legsWalkCycle);
         this._lowerBodySprite.addChild(this._jetStream);
         this._lowerBodySprite.addChild(this._legsContainer);
         this._upperBodySprite.addChild(this._weaponContainer);
         this._upperBodySprite.addChild(this._weaponNozzleContainer);
         _gfxInited = true;
      }
   }
}

