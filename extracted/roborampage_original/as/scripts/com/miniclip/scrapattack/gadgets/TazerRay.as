package com.miniclip.scrapattack.gadgets
{
   import Box2D.Dynamics.b2FilterData;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.actors.BaseActor;
   import flash.geom.Point;
   
   public class TazerRay extends BaseActor
   {
      
      private var _animateConnectionDelaySeconds:Number;
      
      private var _animateConnectionLengthSeconds:Number;
      
      private var _startTargetActor:Actor;
      
      private var _startTargetOffset:Point;
      
      private var _endTargetActor:Actor;
      
      private var _rayLength:Number;
      
      private var _rayRotation:Number;
      
      private var _gunLevel:uint;
      
      private var _showLightningBallAtOrigin:Boolean;
      
      public function TazerRay(param1:World, param2:b2FilterData = null)
      {
         super(param1,param2);
         symbolID = "LightningAsset";
         this._animateConnectionDelaySeconds = 0;
         this._animateConnectionLengthSeconds = 0;
         this._startTargetOffset = new Point(0,0);
         this._gunLevel = 1;
         this._showLightningBallAtOrigin = false;
      }
      
      override public function step(param1:Number) : void
      {
      }
      
      public function get startTargetActor() : Actor
      {
         return this._startTargetActor;
      }
      
      public function set startTargetActor(param1:Actor) : void
      {
         this._startTargetActor = param1;
      }
      
      public function get endTargetActor() : Actor
      {
         return this._endTargetActor;
      }
      
      public function set endTargetActor(param1:Actor) : void
      {
         this._endTargetActor = param1;
      }
      
      public function get rayLength() : Number
      {
         return this._rayLength;
      }
      
      public function set rayLength(param1:Number) : void
      {
         this._rayLength = param1;
      }
      
      public function get rayRotation() : Number
      {
         return this._rayRotation;
      }
      
      public function set rayRotation(param1:Number) : void
      {
         this._rayRotation = param1;
      }
      
      public function get animateConnectionDelaySeconds() : Number
      {
         return this._animateConnectionDelaySeconds;
      }
      
      public function set animateConnectionDelaySeconds(param1:Number) : void
      {
         this._animateConnectionDelaySeconds = param1;
      }
      
      public function get animateConnectionLengthSeconds() : Number
      {
         return this._animateConnectionLengthSeconds;
      }
      
      public function set animateConnectionLengthSeconds(param1:Number) : void
      {
         this._animateConnectionLengthSeconds = param1;
      }
      
      public function get startTargetOffset() : Point
      {
         return this._startTargetOffset;
      }
      
      public function set startTargetOffset(param1:Point) : void
      {
         this._startTargetOffset = param1;
      }
      
      public function get gunLevel() : uint
      {
         return this._gunLevel;
      }
      
      public function set gunLevel(param1:uint) : void
      {
         this._gunLevel = param1;
      }
      
      public function get showLightningBallAtOrigin() : Boolean
      {
         return this._showLightningBallAtOrigin;
      }
      
      public function set showLightningBallAtOrigin(param1:Boolean) : void
      {
         this._showLightningBallAtOrigin = param1;
      }
   }
}

