package com.miniclip.gameutils.gamemenus
{
   import com.miniclip.MiniclipGameManager;
   import com.miniclip.events.GameManagerEvent;
   import com.miniclip.events.HighscoreEvent;
   import com.miniclip.scrapattack.screens.TopLayerClass;
   import flash.display.DisplayObject;
   import flash.display.Sprite;
   import flash.events.Event;
   
   public class ScreenContainer extends Sprite
   {
      
      public var gameInfo:GameInfo;
      
      protected var _screens:Object = {};
      
      protected var _currentScreen:IScreen;
      
      protected var _topLayer:TopLayerClass;
      
      protected var _backgroundColor:uint = 0;
      
      public function ScreenContainer()
      {
         super();
         if(!this.gameInfo)
         {
            this.gameInfo = new GameInfo();
         }
         this.tabEnabled = false;
         this.tabChildren = false;
         if(stage)
         {
            this.handleAddedToStage();
         }
         else
         {
            addEventListener(Event.ADDED_TO_STAGE,this.handleAddedToStage);
         }
      }
      
      protected function init() : void
      {
      }
      
      protected function addScreen(param1:String, param2:IScreen) : IScreen
      {
         this._screens[param1] = param2;
         return param2;
      }
      
      public function goToScreen(param1:String, param2:uint = 0) : void
      {
         this.showScreen(param1);
      }
      
      public function showScreen(param1:String) : void
      {
         var _loc2_:IScreen = this._screens[param1];
         if(_loc2_)
         {
            if(this._currentScreen)
            {
               if(contains(this._currentScreen as Sprite))
               {
                  this._currentScreen.hide();
                  removeChild(this._currentScreen as Sprite);
               }
            }
            this._currentScreen = _loc2_;
            this.addChild(this._currentScreen as Sprite);
            this._currentScreen.show();
            return;
         }
         throw "ERROR! Screen with id: \'" + param1 + "\' was not found.";
      }
      
      public function startGame() : void
      {
         this.startLevel(0);
      }
      
      public function continueGame() : void
      {
         var _loc1_:uint = 0;
         this.startLevel(_loc1_);
      }
      
      public function startLevel(param1:int) : void
      {
         var _loc2_:IGameScreen = null;
         this.showScreen("GameScreen");
         if(this._currentScreen is IGameScreen)
         {
            _loc2_ = this._currentScreen as IGameScreen;
            _loc2_.startLevel(param1);
         }
      }
      
      public function saveHighscore(param1:int = 0) : void
      {
         var _loc2_:Highscores = null;
         if(this._screens["Highscores"])
         {
            this.showScreen("Highscores");
            _loc2_ = this._currentScreen as Highscores;
            _loc2_.saveScore(this.totalScore,param1);
         }
         else
         {
            MiniclipGameManager.services.saveHighscore(this.totalScore,param1);
         }
      }
      
      public function showHighscores(param1:int = 0) : void
      {
         var _loc2_:Highscores = null;
         if(this._screens["Highscores"])
         {
            this.showScreen("Highscores");
            _loc2_ = this._currentScreen as Highscores;
            _loc2_.showHighscores(param1);
         }
         else
         {
            MiniclipGameManager.services.showHighscores(param1);
         }
      }
      
      private function handleAddedToStage(param1:Event = null) : void
      {
         removeEventListener(Event.ADDED_TO_STAGE,this.handleAddedToStage);
         this.initGameManager();
      }
      
      private function addBackground() : void
      {
         this.graphics.beginFill(this._backgroundColor,1);
         this.graphics.drawRect(0,0,stage.stageWidth,stage.stageHeight);
         this.graphics.endFill();
      }
      
      private function initGameManager() : void
      {
         MiniclipGameManager.addEventListener(GameManagerEvent.GAME_READY,this.handleGameManagerReady);
         MiniclipGameManager.init(stage);
      }
      
      override public function addChild(param1:DisplayObject) : DisplayObject
      {
         var _loc2_:DisplayObject = super.addChild(param1);
         if(this._topLayer)
         {
            swapChildren(_loc2_,this._topLayer);
         }
         return _loc2_;
      }
      
      private function handleGameManagerReady(param1:Event) : void
      {
         MiniclipGameManager.removeEventListener(GameManagerEvent.READY,this.handleGameManagerReady);
         this.addBackground();
         if(MiniclipGameManager.services.validateLocation())
         {
            MiniclipGameManager.services.addEventListener(HighscoreEvent.CLOSE,this.handleHSBClosed);
            this.init();
         }
      }
      
      private function handleHSBClosed(param1:HighscoreEvent) : void
      {
         if(!this._screens["Highscores"])
         {
            this.goToScreen("MainMenu");
         }
      }
      
      public function get currentLevel() : int
      {
         var _loc1_:GameScreen = this._screens["GameScreen"] as GameScreen;
         return _loc1_.currentLevel;
      }
      
      public function get totalScore() : Number
      {
         var _loc1_:IGameScreen = this._screens["GameScreen"] as IGameScreen;
         if(_loc1_)
         {
            return _loc1_.totalScore;
         }
         return 0;
      }
   }
}

