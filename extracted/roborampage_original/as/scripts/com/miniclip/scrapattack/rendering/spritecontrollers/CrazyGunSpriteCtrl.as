package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.rendering.Renderer;
   import com.miniclip.scrapattack.actors.crazygun.CrazyGun;
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   
   public class CrazyGunSpriteCtrl extends RobotSpCtrl
   {
      
      private var _wheelA:Sprite;
      
      private var _wheelB:Sprite;
      
      private var _body:Sprite;
      
      private var _base:Sprite;
      
      private var _gun:Sprite;
      
      private var _fireNozzle:MovieClip;
      
      private var _mySprite:Sprite;
      
      public function CrazyGunSpriteCtrl(param1:Renderer, param2:DisplayObjectContainer, param3:Number, param4:Actor = null, param5:Sprite = null)
      {
         super(param1,param2,param3,param4,param5);
      }
      
      override public function update() : void
      {
         var _loc3_:Number = NaN;
         var _loc4_:CrazyGun = null;
         var _loc1_:CrazyGun = actor as CrazyGun;
         var _loc2_:String = _loc1_.getPose();
         if(this._body.getChildAt(0) != _poses[_loc2_])
         {
            this._body.removeChildAt(0);
            _poses[_loc2_].gotoAndPlay(1);
            this._body.addChild(_poses[_loc2_]);
         }
         if(_loc2_ == "attacking" && Boolean(this._gun))
         {
            _loc3_ = _loc1_.orientation == 1 ? _loc1_.weaponAngle * 180 / Math.PI : 180 - _loc1_.weaponAngle * 180 / Math.PI;
            this._gun.rotation = _loc3_;
            _loc4_ = actor as CrazyGun;
            if(_loc4_.weapon.isShooting)
            {
               this._fireNozzle.visible = true;
            }
            else
            {
               this._fireNozzle.visible = true;
            }
         }
         if(_loc2_ != "turning")
         {
            this._body.scaleX = _loc1_.orientation;
         }
         else
         {
            this._body.scaleX = -_loc1_.orientation;
         }
         this._wheelA.rotation = _loc1_.wheelAngleA * 180 / Math.PI;
         this._wheelB.rotation = _loc1_.wheelAngleB * 180 / Math.PI;
         super.update();
         dspObj.rotation = -_loc1_.baseAngle * 180 / Math.PI;
         this._body.rotation = -dspObj.rotation;
         drawHit();
      }
      
      override protected function setDisplayObject(param1:DisplayObject) : void
      {
         if(!(param1 is Sprite))
         {
            return;
         }
         var _loc2_:Sprite = param1 as Sprite;
         super.setDisplayObject(new Sprite());
         this._mySprite = dspObj as Sprite;
         this._body = new Sprite();
         this._wheelA = _loc2_.getChildByName("wheelA") as MovieClip;
         this._wheelB = _loc2_.getChildByName("wheelB") as MovieClip;
         this._base = _loc2_.getChildByName("base") as Sprite;
         addPoseClip("walking",_loc2_);
         addPoseClip("attacking",_loc2_);
         addPoseClip("turning",_loc2_);
         addPoseClip("cocking",_loc2_);
         addPoseClip("cackling",_loc2_);
         addPoseClip("throwing",_loc2_);
         this._mySprite.addChild(this._base);
         this._mySprite.addChild(this._body);
         this._mySprite.addChild(this._wheelA);
         this._mySprite.addChild(this._wheelB);
         this._gun = _poses["attacking"].getChildByName("gun") as Sprite;
         var _loc3_:String = "walking";
         this._body.addChild(_poses[_loc3_]);
         _poses[_loc3_].play();
         var _loc4_:Class = getSymbolClass("EnemyFireNozzle");
         this._fireNozzle = new _loc4_();
         var _loc5_:MovieClip = this._gun.getChildByName("nozzleContainer") as MovieClip;
         _loc5_.addChild(this._fireNozzle);
      }
   }
}

