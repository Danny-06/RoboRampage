package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.rendering.Renderer;
   import com.miniclip.scrapattack.GlobalSettings;
   import com.miniclip.scrapattack.actors.Robot;
   import com.miniclip.scrapattack.actors.bosses.BossActor;
   import com.miniclip.scrapattack.actors.bosses.BossShoulderSaw;
   import com.miniclip.scrapattack.actors.bosses.states.BossState;
   import com.miniclip.scrapattack.particles.SmokeEmitter;
   import com.miniclip.scrapattack.rendering.spritecontrollers.bossweapon.BossBazookaCtrl;
   import com.miniclip.scrapattack.rendering.spritecontrollers.bossweapon.BossFlameCtrl;
   import com.miniclip.scrapattack.rendering.spritecontrollers.bossweapon.BossGunCtrl;
   import com.miniclip.scrapattack.rendering.spritecontrollers.bossweapon.BossWeaponCtrl;
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.geom.Point;
   
   public class BossSpCtrl extends RobotSpCtrl
   {
      
      private var _weaponContainer:Sprite;
      
      private var _currentPose:String;
      
      private var _shoulderSawLeft:MovieClip;
      
      private var _shoulderSawRight:MovieClip;
      
      private var _weaponCtrl:BossWeaponCtrl;
      
      private var _smokeContainer:DisplayObjectContainer;
      
      private var _smokeEmitters:Vector.<SmokeEmitter> = new Vector.<SmokeEmitter>();
      
      private var _smokeEmitterPositions:Vector.<Point> = new Vector.<Point>();
      
      public function BossSpCtrl(param1:Renderer, param2:DisplayObjectContainer, param3:DisplayObjectContainer, param4:Number, param5:Actor = null, param6:* = null)
      {
         this._smokeContainer = param3;
         super(param1,param2,param4,param5,param6);
      }
      
      override public function update() : void
      {
         var _loc4_:int = 0;
         var _loc5_:String = null;
         var _loc6_:MovieClip = null;
         var _loc7_:SmokeEmitter = null;
         super.update();
         var _loc1_:String = (actor as Robot).getPose();
         if(_loc1_ != this._currentPose)
         {
            this._currentPose = _loc1_;
            _loc5_ = actor.symbolID + "." + _loc1_;
            _loc6_ = getSymbolInstance(_loc5_) as MovieClip;
            if(_loc6_)
            {
               if(this._weaponContainer.numChildren > 0)
               {
                  this._weaponContainer.removeChildAt(0);
               }
               this._weaponContainer.addChild(_loc6_);
               this._weaponCtrl = this.getBossWeaponCtrl(_loc6_,(actor as BossActor).currentState);
            }
         }
         this.drawShoulderSaws();
         if(this._weaponCtrl)
         {
            this._weaponCtrl.update();
         }
         drawHit();
         var _loc2_:Number = 1 - actor.health / GlobalSettings.bossDefaultHealth;
         var _loc3_:int = Math.round(_loc2_ * 4);
         _loc4_ = 0;
         while(_loc4_ < this._smokeEmitters.length)
         {
            _loc7_ = this._smokeEmitters[_loc4_];
            if(_loc4_ < _loc3_)
            {
               _loc7_.setActive(true);
               _loc7_.x = dspObj.x + this._smokeEmitterPositions[_loc4_].x;
               _loc7_.y = dspObj.y + this._smokeEmitterPositions[_loc4_].y;
               _loc7_.setStrength(_loc2_ - _loc4_ * 0.05);
            }
            else
            {
               _loc7_.setActive(false);
            }
            _loc7_.update();
            _loc4_++;
         }
      }
      
      private function getBossWeaponCtrl(param1:Sprite, param2:BossState) : BossWeaponCtrl
      {
         var _loc3_:BossWeaponCtrl = null;
         switch(param2.pose)
         {
            case "BazookaAttack":
               _loc3_ = new BossBazookaCtrl(param1,param2);
               break;
            case "FlameAttack":
               _loc3_ = new BossFlameCtrl(param1,param2);
               break;
            case "GunAttack":
               _loc3_ = new BossGunCtrl(param1,param2);
         }
         return _loc3_;
      }
      
      private function drawShoulderSaws() : void
      {
         var _loc1_:BossShoulderSaw = (actor as BossActor).shoulderSawLeft;
         var _loc2_:BossShoulderSaw = (actor as BossActor).shoulderSawRight;
         if(Boolean(_loc1_ && _loc2_) && Boolean(this._shoulderSawLeft) && Boolean(this._shoulderSawRight))
         {
            if(_loc1_.turnedOn)
            {
               this._shoulderSawLeft.play();
               this._shoulderSawLeft.visible = true;
               this._shoulderSawLeft.x = _loc1_.currentPos.x * _scale;
               this._shoulderSawLeft.y = _loc1_.currentPos.y * _scale;
            }
            else
            {
               this._shoulderSawLeft.stop();
               this._shoulderSawLeft.visible = false;
            }
            if(_loc2_.turnedOn)
            {
               this._shoulderSawRight.play();
               this._shoulderSawRight.visible = true;
               this._shoulderSawRight.x = _loc2_.currentPos.x * _scale;
               this._shoulderSawRight.y = _loc2_.currentPos.y * _scale;
            }
            else
            {
               this._shoulderSawRight.stop();
               this._shoulderSawRight.visible = false;
            }
         }
      }
      
      override protected function removeFromRenderer() : void
      {
         super.removeFromRenderer();
         var _loc1_:int = 0;
         while(_loc1_ < 4)
         {
            emitterManager.removeEmitter(this._smokeEmitters[_loc1_]);
            _loc1_++;
         }
      }
      
      override protected function setDisplayObject(param1:DisplayObject) : void
      {
         var _loc5_:SmokeEmitter = null;
         super.setDisplayObject(param1);
         var _loc2_:Sprite = (dspObj as Sprite).getChildByName("body") as Sprite;
         this._weaponContainer = (dspObj as Sprite).getChildByName("weapon") as Sprite;
         this._shoulderSawLeft = (dspObj as Sprite).getChildByName("left_saw") as MovieClip;
         this._shoulderSawRight = (dspObj as Sprite).getChildByName("right_saw") as MovieClip;
         this._currentPose = "";
         var _loc3_:Array = [new Point(137,41),new Point(-138,45),new Point(-50,-40),new Point(25,-30)];
         var _loc4_:int = 0;
         while(_loc4_ < 4)
         {
            _loc5_ = new SmokeEmitter(_container);
            _loc5_.setScale(1.5);
            this._smokeEmitters.push(_loc5_);
            this._smokeEmitterPositions.push(_loc3_[_loc4_] as Point);
            emitterManager.addEmitter(_loc5_);
            _loc4_++;
         }
      }
   }
}

