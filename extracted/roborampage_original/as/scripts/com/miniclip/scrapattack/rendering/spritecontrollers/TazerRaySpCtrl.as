package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.rendering.ActorSpriteCtrl;
   import com.miniclip.box2dgame.rendering.Renderer;
   import com.miniclip.scrapattack.gadgets.TazerRay;
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   
   public class TazerRaySpCtrl extends ActorSpriteCtrl
   {
      
      private var _tazerRayActor:TazerRay;
      
      private var _tazerRayGraphics:TazerRayMasked;
      
      public function TazerRaySpCtrl(param1:Renderer, param2:DisplayObjectContainer, param3:Number, param4:Actor = null, param5:DisplayObject = null)
      {
         this._tazerRayActor = param4 as TazerRay;
         var _loc6_:Boolean = this._tazerRayActor.endTargetActor != null;
         this._tazerRayGraphics = new TazerRayMasked(this._tazerRayActor.gunLevel,this._tazerRayActor.showLightningBallAtOrigin,_loc6_);
         super(param1,param2,param3,param4,this._tazerRayGraphics);
         if(!(this._tazerRayActor.showLightningBallAtOrigin || this._tazerRayActor.animateConnectionLengthSeconds == 0 && this._tazerRayActor.animateConnectionDelaySeconds == 0))
         {
            this._tazerRayGraphics.animateConnection(this._tazerRayActor.animateConnectionDelaySeconds,this._tazerRayActor.animateConnectionLengthSeconds);
         }
         if(this._tazerRayActor.endTargetActor == null)
         {
            this._tazerRayGraphics.alpha = 0.55;
         }
      }
      
      override public function update() : void
      {
         if(Boolean(this._tazerRayActor) && Boolean(this._tazerRayActor.startTargetActor))
         {
            dspObj.x = (this._tazerRayActor.startTargetActor.position.x + this._tazerRayActor.startTargetOffset.x + this._tazerRayActor.centerOffset.x) * _scale;
            dspObj.y = (this._tazerRayActor.startTargetActor.position.y + this._tazerRayActor.startTargetOffset.y + this._tazerRayActor.centerOffset.y) * _scale;
            this._tazerRayGraphics.rayLength = this._tazerRayActor.rayLength * _scale;
            this._tazerRayGraphics.rayRotation = this._tazerRayActor.rayRotation;
            this._tazerRayGraphics.updateLightningBall();
         }
      }
   }
}

