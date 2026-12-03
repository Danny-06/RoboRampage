package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import com.miniclip.scrapattack.rendering.utils.DelayedTween;
   import fl.transitions.easing.Regular;
   import flash.display.BlendMode;
   import flash.display.Sprite;
   import flash.utils.getDefinitionByName;
   
   public class TazerRayMasked extends Sprite
   {
      
      private var _lightningBallEnd:Sprite;
      
      private var _lightningBallEndLayer:Sprite;
      
      private var _gunLevel:uint;
      
      protected var _tilingLightning:TazerRayTiling;
      
      protected var _maskClip:Sprite;
      
      protected var _rayLength:Number;
      
      protected var _maskTween:DelayedTween;
      
      protected var _lightningBallOrigin:Sprite;
      
      public function TazerRayMasked(param1:uint, param2:Boolean = false, param3:Boolean = true)
      {
         super();
         this._gunLevel = param1;
         this._tilingLightning = new TazerRayTiling(param1);
         var _loc4_:Object = getDefinitionByName("assets.TaserLightningBallLevel" + param1);
         this._lightningBallEnd = new _loc4_();
         addChild(this._tilingLightning);
         this._lightningBallEndLayer = new Sprite();
         this._lightningBallEndLayer.addChild(this._lightningBallEnd);
         addChild(this._lightningBallEndLayer);
         if(param2)
         {
            this._lightningBallOrigin = new _loc4_();
            this._lightningBallOrigin.blendMode = BlendMode.LIGHTEN;
            addChild(this._lightningBallOrigin);
         }
         if(param3 == false)
         {
            this._lightningBallEnd.scaleX = this._lightningBallEnd.scaleY = 0.2 + param1 / 10 * 1.7;
         }
         this._maskClip = new Sprite();
         this.setMaskWidth(100);
         addChild(this._maskClip);
         this._tilingLightning.mask = this._maskClip;
      }
      
      protected function setMaskWidth(param1:Number) : void
      {
         this._maskClip.graphics.clear();
         this._maskClip.graphics.beginFill(16776960);
         this._maskClip.graphics.drawRect(-10,-36,param1 + 10,72);
         this._maskClip.graphics.endFill();
         this._tilingLightning.setWidth(param1);
         this._lightningBallEnd.x = param1 - (1 + this._gunLevel * 1.5);
      }
      
      public function animateConnection(param1:Number, param2:Number) : void
      {
         this.stopTween();
         this._maskClip.scaleX = 0;
         this._maskTween = new DelayedTween(this._maskClip,"scaleX",Regular.easeIn,0,1,param2,true,param1);
      }
      
      public function updateLightningBall() : void
      {
         this._lightningBallEnd.rotation = Math.random() * 360;
         if(this._lightningBallOrigin)
         {
            this._lightningBallOrigin.rotation = Math.random() * 360;
         }
      }
      
      protected function stopTween() : void
      {
         if(this._maskTween != null)
         {
            if(this._maskTween.isPlaying)
            {
               this._maskTween.stop();
               this._maskTween = null;
            }
         }
      }
      
      public function get rayLength() : Number
      {
         return this._rayLength;
      }
      
      public function set rayLength(param1:Number) : void
      {
         this._rayLength = param1;
         this.setMaskWidth(param1);
      }
      
      public function set rayRotation(param1:Number) : void
      {
         this._tilingLightning.rotation = param1 * 180 / Math.PI;
         this._maskClip.rotation = this._tilingLightning.rotation;
         this._lightningBallEndLayer.rotation = this._tilingLightning.rotation;
      }
   }
}

