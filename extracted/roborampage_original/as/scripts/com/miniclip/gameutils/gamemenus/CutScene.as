package com.miniclip.gameutils.gamemenus
{
   import flash.display.InteractiveObject;
   import flash.display.Loader;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.events.MouseEvent;
   import flash.net.URLRequest;
   
   public class CutScene extends Sprite
   {
      
      public static const SKIPPED:String = "skipped";
      
      public static const FINISHED:String = "finished";
      
      private var _loader:Loader;
      
      private var _cutScene:MovieClip;
      
      private var _skipButton:InteractiveObject;
      
      public function CutScene()
      {
         super();
         this._loader = new Loader();
         this._loader.contentLoaderInfo.addEventListener(Event.INIT,this.handleInit);
         addChild(this._loader);
         addEventListener(Event.ADDED_TO_STAGE,this.handleAddedToStage);
         addEventListener(Event.REMOVED_FROM_STAGE,this.handleRemovedFromStage);
      }
      
      public function load(param1:String) : void
      {
         var _loc2_:URLRequest = new URLRequest(param1);
         this._loader.load(_loc2_);
      }
      
      private function handleRemovedFromStage(param1:Event) : void
      {
         if(this._cutScene)
         {
            this._cutScene.gotoAndStop(1);
         }
      }
      
      private function _play() : void
      {
         if(this._cutScene)
         {
            this._cutScene.gotoAndPlay(1);
            addEventListener(Event.ENTER_FRAME,this.handleEnterFrame);
            if(this._skipButton)
            {
               addChild(this._skipButton);
            }
         }
      }
      
      private function handleInit(param1:Event) : void
      {
         this._loader.contentLoaderInfo.removeEventListener(Event.INIT,this.handleInit);
         if(this._loader.content)
         {
            if(this._loader.content is MovieClip)
            {
               this._cutScene = this._loader.content as MovieClip;
               this._cutScene.stop();
               if(stage)
               {
                  this._play();
               }
            }
         }
      }
      
      private function handleEnterFrame(param1:Event) : void
      {
         if(this._cutScene.totalFrames > 0)
         {
            if(this._cutScene.currentFrame == this._cutScene.totalFrames)
            {
               removeEventListener(Event.ENTER_FRAME,this.handleEnterFrame);
               dispatchEvent(new Event(FINISHED));
            }
         }
      }
      
      private function handleAddedToStage(param1:Event) : void
      {
         this._play();
      }
      
      private function handleSkip(param1:MouseEvent) : void
      {
         removeEventListener(Event.ENTER_FRAME,this.handleEnterFrame);
         dispatchEvent(new Event(SKIPPED));
      }
      
      public function get skipButton() : InteractiveObject
      {
         return this._skipButton;
      }
      
      public function set skipButton(param1:InteractiveObject) : void
      {
         if(this._skipButton)
         {
            this._skipButton.removeEventListener(MouseEvent.CLICK,this.handleSkip);
         }
         this._skipButton = param1;
         this._skipButton.addEventListener(MouseEvent.CLICK,this.handleSkip);
      }
   }
}

