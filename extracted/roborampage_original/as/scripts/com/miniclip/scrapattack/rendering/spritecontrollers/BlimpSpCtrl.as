package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.rendering.Renderer;
   import com.miniclip.scrapattack.GlobalSettings;
   import com.miniclip.scrapattack.actors.blimps.Blimp;
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   
   public class BlimpSpCtrl extends RobotSpCtrl
   {
      
      private var _gun:Sprite;
      
      private var _body:Sprite;
      
      private var _mySprite:Sprite;
      
      public function BlimpSpCtrl(param1:Renderer, param2:DisplayObjectContainer, param3:Number, param4:Actor = null, param5:* = null)
      {
         super(param1,param2,param3,param4,param5);
      }
      
      override public function update() : void
      {
         var _loc1_:Blimp = null;
         var _loc2_:String = null;
         var _loc3_:Number = NaN;
         super.update();
         if(_gfxInited)
         {
            _loc1_ = actor as Blimp;
            dspObj.scaleX = _loc1_.orientation;
            this._gun.rotation = _loc1_.orientation == 1 ? _loc1_.weaponAngle * 180 / Math.PI : 180 - _loc1_.weaponAngle * 180 / Math.PI;
            _loc2_ = _loc1_.getPose();
            this._gun.visible = _loc2_ == "attacking";
            if(this._body.getChildAt(0) != _poses[_loc2_])
            {
               this._body.removeChildAt(0);
               if(_poses[_loc2_] is MovieClip)
               {
                  _poses[_loc2_].gotoAndPlay(1);
               }
               this._body.addChild(_poses[_loc2_]);
            }
            this._body.rotation = (_loc1_.orientation * actor.linearVelocity.x / GlobalSettings.flyingRobotMaxSpeed * 20 - this._body.rotation) / 25 + this._body.rotation;
            _loc3_ = 20;
            if(this._body.rotation > _loc3_)
            {
               this._body.rotation = _loc3_;
            }
            if(this._body.rotation < -_loc3_)
            {
               this._body.rotation = -_loc3_;
            }
            drawHit();
         }
      }
      
      override protected function setDisplayObject(param1:DisplayObject) : void
      {
         if(!(param1 is Sprite))
         {
            return;
         }
         var _loc2_:Sprite = param1 as Sprite;
         super.setDisplayObject(param1);
         if(param1)
         {
            super.setDisplayObject(new Sprite());
            this._mySprite = dspObj as Sprite;
            this._body = new Sprite();
            addPoseClip("travelling",_loc2_);
            addPoseClip("bombing",_loc2_);
            addPoseClip("hatch_opening",_loc2_);
            addPoseClip("hatch_closing",_loc2_);
            addPoseClip("deploying_gun",_loc2_);
            addPoseClip("attacking",_loc2_);
            addPoseClip("retracting_gun",_loc2_);
            _poses["travelling"].play();
            this._body.addChild(_poses["travelling"]);
            this._gun = _loc2_.getChildByName("cannon") as Sprite;
            _loc2_.removeChild(this._gun);
            this._mySprite.addChild(this._gun);
            this._mySprite.addChild(this._body);
            if(this._gun)
            {
               _gfxInited = true;
            }
         }
      }
   }
}

