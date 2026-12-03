package com.miniclip.scrapattack.screens
{
   import com.miniclip.gameutils.gamemenus.IGameScreen;
   import com.miniclip.gameutils.gamemenus.ScreenContainer;
   import com.miniclip.gameutils.waves.WaveLoader;
   import com.miniclip.scrapattack.GameWrapper;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import com.miniclip.scrapattack.utils.PersistencyManager;
   import com.miniclip.scrapattack.utils.Statistics;
   import com.miniclip.scrapattack.utils.YoMeLoader;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.events.ProgressEvent;
   import flash.events.TimerEvent;
   import flash.system.ApplicationDomain;
   import flash.text.TextField;
   import flash.utils.Timer;
   
   public class ScrapAttackGameScreen extends Sprite implements IGameScreen
   {
      
      private var _container:ScreenContainer;
      
      private var _playerScore:int = 0;
      
      private var _soundTrace:TextField;
      
      private var _waveLoader:WaveLoader;
      
      private var _waveLoaded:Boolean;
      
      private var _gameWrapper:GameWrapper;
      
      private var _yomeLoader:YoMeLoader;
      
      private var _soundManager:ScrapAttackAudio;
      
      private var _waitTimer:Timer;
      
      private var _progressBar:AssetsProgressBar;
      
      private var _stats:Statistics;
      
      private var _persistencyManager:PersistencyManager;
      
      public function ScrapAttackGameScreen(param1:ScreenContainer, param2:ScrapAttackAudio, param3:YoMeLoader, param4:String)
      {
         super();
         this._persistencyManager = new PersistencyManager();
         this._container = param1;
         this._yomeLoader = param3;
         this._soundManager = param2;
         this.initWaveLoader(param4);
      }
      
      public function startLevel(param1:int) : void
      {
         if(param1 == 0)
         {
            this._playerScore = 0;
         }
      }
      
      public function get currentLevel() : int
      {
         return 0;
      }
      
      public function get totalScore() : Number
      {
         return this._playerScore;
      }
      
      public function show() : void
      {
         this._progressBar.show();
         this.waitForWaveLoader();
      }
      
      public function hide() : void
      {
         this.destroyGame();
      }
      
      private function initGame() : void
      {
         if(this._gameWrapper)
         {
            if(this.contains(this._gameWrapper))
            {
               removeChild(this._gameWrapper);
            }
         }
         this._gameWrapper = new GameWrapper(this._waveLoader.waves,this._yomeLoader,this._soundManager);
         this._gameWrapper.addEventListener(Event.COMPLETE,this.handleGameWrapperComplete,false,0,true);
         this._gameWrapper.addEventListener(Event.INIT,this.handleGameWrapperInit,false,0,true);
         addChild(this._gameWrapper);
         Main.trackData("GameStart");
         this._stats = new Statistics(this._gameWrapper,this._persistencyManager.getPlayCount());
         this._stats.start();
      }
      
      private function destroyGame() : void
      {
         this._gameWrapper.destroy();
         this.removeChild(this._gameWrapper);
         this._gameWrapper = null;
      }
      
      private function waitForWaveLoader() : void
      {
         this._waitTimer = new Timer(100,0);
         this._waitTimer.addEventListener(TimerEvent.TIMER,this.handleWaitTimer);
         this._waitTimer.start();
      }
      
      private function handleWaitTimer(param1:TimerEvent) : void
      {
         if(this._waveLoaded)
         {
            this._waitTimer.removeEventListener(TimerEvent.TIMER,this.handleWaitTimer);
            this.initGame();
         }
      }
      
      private function handleGameWrapperInit(param1:Event) : void
      {
         if(this._progressBar)
         {
            if(contains(this._progressBar))
            {
               removeChild(this._progressBar);
            }
         }
      }
      
      private function handleGameWrapperComplete(param1:Event) : void
      {
         this._gameWrapper.removeEventListener(Event.COMPLETE,this.handleGameWrapperComplete);
         this._playerScore = this._gameWrapper.playerScore;
         this._stats.finish();
         Main.trackData("GameOver");
         Main.trackData("GameData",this._stats.serialize());
         this._container.saveHighscore();
         this._persistencyManager.incrementPlayCount();
      }
      
      private function initWaveLoader(param1:String) : void
      {
         this._waveLoader = new WaveLoader(ApplicationDomain.currentDomain);
         this._waveLoader.addEventListener(Event.COMPLETE,this.handleWaveLoaderComplete);
         this._waveLoader.addEventListener(ProgressEvent.PROGRESS,this.handleWaveLoaderProgress);
         this._waveLoader.load(param1);
         this._progressBar = new AssetsProgressBar();
         addChild(this._progressBar);
      }
      
      private function handleWaveLoaderComplete(param1:Event) : void
      {
         this._waveLoaded = true;
      }
      
      private function handleWaveLoaderProgress(param1:Event) : void
      {
         if(this._progressBar)
         {
            this._progressBar.update(this._waveLoader.percentageLoaded);
         }
      }
   }
}

