package com.miniclip.gameutils.gamemenus
{
   import flash.display.SimpleButton;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.events.KeyboardEvent;
   import flash.events.MouseEvent;
   
   public class BaseScreen extends Sprite implements IScreen
   {
      
      protected var _container:ScreenContainer;
      
      protected var _gfx:Sprite;
      
      protected var _musicClass:Class;
      
      public function BaseScreen(param1:ScreenContainer, param2:Class = null, param3:Class = null)
      {
         super();
         if(!param1)
         {
            throw "[Screen]constructor. You must specify a container.";
         }
         this._container = param1;
         this._musicClass = param3;
         if(param2)
         {
            this._gfx = new param2() as Sprite;
            this.initGFX();
            addChild(this._gfx);
         }
         if(this._container.stage)
         {
            this.handleContainerAddedToStage(null);
         }
         else
         {
            this._container.addEventListener(Event.ADDED_TO_STAGE,this.handleContainerAddedToStage);
         }
      }
      
      public function show() : void
      {
         this._container.stage.addEventListener(KeyboardEvent.KEY_UP,this.handleKeyPress,false,0,true);
      }
      
      public function hide() : void
      {
         this._container.stage.removeEventListener(KeyboardEvent.KEY_UP,this.handleKeyPress);
      }
      
      protected function init() : void
      {
      }
      
      protected function initGFX() : void
      {
         var _loc1_:SimpleButton = null;
         if(this._gfx)
         {
            _loc1_ = this._gfx.getChildByName("btnBack") as SimpleButton;
            if(_loc1_)
            {
               _loc1_.addEventListener(MouseEvent.CLICK,this.handleClickBack);
            }
         }
      }
      
      protected function handleClickBack(param1:MouseEvent) : void
      {
         this._container.goToScreen("MainMenu");
      }
      
      protected function onKeyPressed(param1:KeyboardEvent = null) : void
      {
      }
      
      private function handleKeyPress(param1:KeyboardEvent) : void
      {
         this.onKeyPressed(param1);
      }
      
      private function handleContainerAddedToStage(param1:Event) : void
      {
         removeEventListener(Event.ADDED_TO_STAGE,this.handleContainerAddedToStage);
         this.init();
      }
   }
}

