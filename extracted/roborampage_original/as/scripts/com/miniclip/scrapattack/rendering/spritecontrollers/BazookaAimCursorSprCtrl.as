package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.rendering.ActorSpriteCtrl;
   import com.miniclip.box2dgame.rendering.Renderer;
   import com.miniclip.scrapattack.gadgets.BazookaAimCursor;
   import flash.display.DisplayObjectContainer;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   
   public class BazookaAimCursorSprCtrl extends ActorSpriteCtrl
   {
      
      private var _missileIndicator:MovieClip;
      
      private var _bazookaAimCursorActor:BazookaAimCursor;
      
      private var _crosshair:MovieClip;
      
      public function BazookaAimCursorSprCtrl(param1:Renderer, param2:DisplayObjectContainer, param3:Number, param4:Actor = null, param5:Sprite = null)
      {
         super(param1,param2,param3,param4,param5);
      }
      
      override protected function addToRenderer() : void
      {
         this._bazookaAimCursorActor = actor as BazookaAimCursor;
         this._missileIndicator = dspObj["s_missile"] as MovieClip;
         this._crosshair = dspObj["s_crosshair"] as MovieClip;
         this._crosshair.stop();
         this.updateReloadTimePercent();
         this._missileIndicator.visible = false;
         super.addToRenderer();
      }
      
      override public function update() : void
      {
         super.update();
         this.updateReloadTimePercent();
         if(this._bazookaAimCursorActor == null || this._bazookaAimCursorActor.currentRocket == null)
         {
            this._missileIndicator.visible = false;
         }
         else
         {
            this._missileIndicator.rotation = this._bazookaAimCursorActor.currentRocket.angle;
            if(this._missileIndicator.rotation != 0)
            {
               this._missileIndicator.visible = true;
            }
         }
      }
      
      private function updateReloadTimePercent() : void
      {
         if(this._bazookaAimCursorActor != null)
         {
            this._crosshair.gotoAndStop(this._bazookaAimCursorActor.reloadTimePercent);
         }
      }
      
      override public function set actor(param1:Actor) : void
      {
         super.actor = param1;
         this._bazookaAimCursorActor = param1 as BazookaAimCursor;
      }
   }
}

