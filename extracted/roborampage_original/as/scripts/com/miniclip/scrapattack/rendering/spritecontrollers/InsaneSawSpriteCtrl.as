package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.rendering.Renderer;
   import com.miniclip.scrapattack.actors.insanesaw.InsaneSaw;
   import com.miniclip.scrapattack.particles.SparkEmitter;
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.geom.Point;
   
   public class InsaneSawSpriteCtrl extends RobotSpCtrl
   {
      
      private var _effectsContainer:DisplayObjectContainer;
      
      private var _wheel:Sprite;
      
      private var _head:Sprite;
      
      private var _insaneSaw:InsaneSaw;
      
      private var _arm:Sprite;
      
      private var _mySprite:Sprite;
      
      private var _sawOffsetsX:Array = [0,0,0,0,0,0,0,0,0,0,-1,-2,-3,-3,-4,-4,-5,-5,-5,-5,-6,-7,-8,-9,-10,-11,-12,-13,-13,-13,-13,-13,-13,-13,-13,-13,-13,-13,-13,-13,-13,-11,-8,-6,-1];
      
      private var _sawOffsetsY:Array = [0,-1,-2,-3,-4,-5,-6,-7,-8,-9,-13,-14,-15,-16,-17,-18,-19,-21,-22,-23,-24,-24,-25,-25,-26,-26,-27,-28,-29,-30,-30,-30,-30,-30,-30,-30,-30,-30,-30,-30,-25,-20,-15,-10,-5];
      
      private var _sparkEmitter:SparkEmitter;
      
      public function InsaneSawSpriteCtrl(param1:Renderer, param2:DisplayObjectContainer, param3:DisplayObjectContainer, param4:Number, param5:Actor = null, param6:Sprite = null)
      {
         this._effectsContainer = param3;
         this._insaneSaw = param5 as InsaneSaw;
         super(param1,param2,param4,param5,param6);
      }
      
      override public function update() : void
      {
         var _loc3_:MovieClip = null;
         var _loc4_:int = 0;
         var _loc5_:int = 0;
         var _loc6_:Number = NaN;
         var _loc7_:Number = NaN;
         var _loc8_:Number = NaN;
         var _loc9_:Number = NaN;
         var _loc10_:Number = NaN;
         var _loc11_:Point = null;
         var _loc12_:Point = null;
         var _loc13_:Point = null;
         var _loc1_:String = this._insaneSaw.getPose();
         var _loc2_:Number = this._insaneSaw.motorAngle;
         this._wheel.rotation = _loc2_ * 180 / Math.PI;
         this._wheel.visible = _loc1_ == "defending" || _loc1_ == "following" || _loc1_ == "charging";
         if(this._wheel.visible)
         {
            if(this._insaneSaw.orientation != 0)
            {
               this._head.scaleX = this._insaneSaw.orientation > 0 ? Math.abs(this._head.scaleX) : -Math.abs(this._head.scaleX);
            }
         }
         if(this._head.getChildAt(0) != _poses[_loc1_])
         {
            this._head.removeChildAt(0);
            _poses[_loc1_].gotoAndPlay(1);
            this._head.addChild(_poses[_loc1_]);
         }
         if(this._insaneSaw.sawContact && Boolean(this._insaneSaw.sawContactInfo))
         {
            _loc3_ = _poses[_loc1_] as MovieClip;
            _loc4_ = int(this._sawOffsetsX.length);
            _loc5_ = _loc3_.currentFrame;
            _loc6_ = this._insaneSaw.angle;
            _loc7_ = (45 + this._sawOffsetsX[_loc5_ % _loc4_]) * this._insaneSaw.orientation;
            _loc8_ = -55 + this._sawOffsetsY[_loc5_ % _loc4_];
            if(this._insaneSaw.orientation == -1)
            {
               _loc7_ -= 15;
            }
            _loc9_ = _loc7_ * Math.cos(_loc6_) - _loc8_ * Math.sin(_loc6_);
            _loc10_ = Math.sin(_loc6_) * _loc7_ + Math.cos(_loc6_) * _loc8_;
            this._sparkEmitter.x = this._mySprite.x + _loc9_;
            this._sparkEmitter.y = this._mySprite.y + _loc10_;
            _loc11_ = this._insaneSaw.sawContactInfo.actorA.position;
            _loc12_ = this._insaneSaw.sawContactInfo.actorB.position;
            _loc13_ = new Point(_loc11_.x - _loc12_.x,_loc11_.y - _loc12_.y);
            _loc13_.normalize(1);
            this._sparkEmitter.setVelocity(_loc13_);
            this._sparkEmitter.setActive(true);
         }
         else
         {
            this._sparkEmitter.setActive(false);
         }
         super.update();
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
         this._wheel = _loc2_.getChildByName("wheel") as MovieClip;
         this._head = new Sprite();
         this._mySprite.addChild(this._head);
         this._mySprite.addChild(this._wheel);
         addPoseClip("following",_loc2_);
         addPoseClip("defending",_loc2_);
         addPoseClip("charging",_loc2_);
         addPoseClip("turning",_loc2_);
         addPoseClip("excited",_loc2_);
         this._head.addChild(_poses["following"]);
         _poses["following"].play();
      }
      
      override protected function addToRenderer() : void
      {
         this._sparkEmitter = new SparkEmitter(this._effectsContainer);
         this._sparkEmitter.setActive(false);
         emitterManager.addEmitter(this._sparkEmitter);
         super.addToRenderer();
      }
      
      override protected function removeFromRenderer() : void
      {
         super.removeFromRenderer();
         emitterManager.removeEmitter(this._sparkEmitter);
      }
   }
}

