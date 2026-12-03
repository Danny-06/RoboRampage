package com.miniclip.gameutils.gamemenus
{
   import com.miniclip.gameutils.gamemenus.gfx.LoadingGameGfx;
   import flash.display.SimpleButton;
   import flash.events.Event;
   import flash.events.MouseEvent;
   
   public class GameScreen extends BaseScreen
   {
      
      protected var _currentLevel:int;
      
      protected var _totalScore:Number = 0;
      
      protected var _cutScene:CutScene;
      
      public var useCutScenes:Boolean = false;
      
      public function GameScreen(param1:ScreenContainer, param2:Class = null)
      {
         if(!param2)
         {
            param2 = LoadingGameGfx;
         }
         super(param1,param2);
      }
      
      public function startLevel(param1:int) : void
      {
         this._currentLevel = param1;
         if(this.useCutScenes)
         {
            this.playCutScene();
         }
         else
         {
            this.startGame();
         }
      }
      
      override protected function initGFX() : void
      {
         var _loc1_:SimpleButton = _gfx.getChildByName("btnBack") as SimpleButton;
         if(_loc1_)
         {
            _loc1_.addEventListener(MouseEvent.CLICK,handleClickBack);
         }
      }
      
      protected function startGame() : void
      {
      }
      
      protected function playCutScene() : void
      {
         if(this._currentLevel < 0)
         {
            return;
         }
         this.hideLoadingScreen();
         if(this._cutScene)
         {
            this._cutScene.addEventListener(CutScene.SKIPPED,this.handleCutSceneSkipped,false,0,true);
            this._cutScene.addEventListener(CutScene.FINISHED,this.handleCutSceneFinished,false,0,true);
            addChild(this._cutScene);
         }
         else
         {
            this.startGame();
         }
      }
      
      protected function removeCutScene() : void
      {
         if(this._cutScene)
         {
            this._cutScene.removeEventListener(CutScene.SKIPPED,this.handleCutSceneSkipped);
            this._cutScene.removeEventListener(CutScene.FINISHED,this.handleCutSceneFinished);
            if(contains(this._cutScene))
            {
               removeChild(this._cutScene);
            }
         }
      }
      
      protected function showLoadingScreen() : void
      {
         if(_gfx)
         {
            if(!contains(_gfx))
            {
               addChild(_gfx);
            }
         }
      }
      
      protected function hideLoadingScreen() : void
      {
         if(_gfx)
         {
            if(contains(_gfx))
            {
               removeChild(_gfx);
            }
         }
      }
      
      private function _startGame() : void
      {
         if(this._currentLevel < 0)
         {
            return;
         }
         this.hideLoadingScreen();
         this.removeCutScene();
         this.startGame();
      }
      
      private function handleCutSceneFinished(param1:Event) : void
      {
         this._startGame();
      }
      
      private function handleCutSceneSkipped(param1:Event) : void
      {
         this._startGame();
      }
      
      public function get currentLevel() : int
      {
         return this._currentLevel;
      }
      
      public function set currentLevel(param1:int) : void
      {
         this._currentLevel = param1;
      }
      
      public function get totalScore() : Number
      {
         return this._totalScore;
      }
      
      public function set totalScore(param1:Number) : void
      {
         this._totalScore = param1;
      }
      
      public function get cutScene() : CutScene
      {
         return this._cutScene;
      }
      
      public function set cutScene(param1:CutScene) : void
      {
         this._cutScene = param1;
         this.useCutScenes = param1 != null;
      }
   }
}

