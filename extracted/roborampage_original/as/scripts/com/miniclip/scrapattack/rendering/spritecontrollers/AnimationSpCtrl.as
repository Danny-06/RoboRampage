package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.rendering.ActorSpriteCtrl;
   import com.miniclip.box2dgame.rendering.Renderer;
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.MovieClip;
   
   public class AnimationSpCtrl extends ActorSpriteCtrl
   {
      
      private var _frames:int;
      
      private var _frmcnt:int = 0;
      
      private var _finished:Boolean = false;
      
      public function AnimationSpCtrl(param1:Renderer, param2:DisplayObjectContainer, param3:Number, param4:Actor = null, param5:DisplayObject = null)
      {
         super(param1,param2,param3,param4,param5);
      }
      
      override public function update() : void
      {
         super.update();
         if(this._frmcnt == this._frames && !this._finished)
         {
            (dspObj as MovieClip).stop();
            this._finished = true;
         }
         ++this._frmcnt;
      }
      
      override protected function setDisplayObject(param1:DisplayObject) : void
      {
         super.setDisplayObject(param1);
         (dspObj as MovieClip).play();
         this._frames = (dspObj as MovieClip).totalFrames;
      }
   }
}

