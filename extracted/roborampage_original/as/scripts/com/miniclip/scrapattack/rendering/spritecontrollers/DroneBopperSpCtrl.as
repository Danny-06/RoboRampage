package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.rendering.Renderer;
   import com.miniclip.scrapattack.actors.dronebopper.DroneBopperActor;
   import com.miniclip.scrapattack.utils.ClassUtil;
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   
   public class DroneBopperSpCtrl extends RobotSpCtrl
   {
      
      private var _cargo:Sprite;
      
      private var _body:Sprite;
      
      private var _mySprite:Sprite;
      
      private var _storedRotation:Number = 0;
      
      public function DroneBopperSpCtrl(param1:Renderer, param2:DisplayObjectContainer, param3:Number, param4:Actor = null, param5:* = null)
      {
         super(param1,param2,param3,param4,param5);
      }
      
      private function get droneBopper() : DroneBopperActor
      {
         return actor as DroneBopperActor;
      }
      
      override public function update() : void
      {
         var _loc1_:DroneBopperActor = null;
         var _loc2_:String = null;
         super.update();
         if(_gfxInited)
         {
            _loc1_ = this.droneBopper;
            _loc2_ = _loc1_.getPose();
            if(this._body.getChildAt(0) != _poses[_loc2_])
            {
               this._body.removeChildAt(0);
               if(_poses[_loc2_] is MovieClip)
               {
                  _poses[_loc2_].gotoAndPlay(1);
               }
               this._body.addChild(_poses[_loc2_]);
            }
            if(this.droneBopper.cargo == null)
            {
               if(this._cargo != null)
               {
                  this._mySprite.removeChild(this._cargo);
                  this._cargo = null;
               }
            }
            drawHit();
         }
      }
      
      override protected function setDisplayObject(param1:DisplayObject) : void
      {
         var _loc3_:int = 0;
         var _loc4_:Sprite = null;
         var _loc5_:DisplayObject = null;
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
            _loc3_ = 0;
            while(_loc3_ < _loc2_.numChildren)
            {
               _loc5_ = _loc2_.getChildAt(_loc3_);
               addPoseClip(_loc5_.name,_loc2_);
               _loc3_++;
            }
            _poses["fly"].play();
            this._body.addChild(_poses["fly"]);
            _loc4_ = ClassUtil.getInstance("assets." + this.droneBopper.cargo.symbolID) as Sprite;
            this._cargo = _loc4_.getChildByName("cargo") as Sprite;
            if(this._cargo)
            {
               this._mySprite.addChild(this._cargo);
            }
            this._mySprite.addChild(this._body);
            _gfxInited = true;
         }
      }
   }
}

