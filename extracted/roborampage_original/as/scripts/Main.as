package
{
   import assets.CreditsScreen;
   import assets.GameOverScreen;
   import assets.LoadingScreen;
   import com.miniclip.MiniclipGameManager;
   import com.miniclip.gamemanager.absoluteURI;
   import com.miniclip.gameutils.gamemenus.BaseScreen;
   import com.miniclip.gameutils.gamemenus.Highscores;
   import com.miniclip.gameutils.gamemenus.ScreenContainer;
   import com.miniclip.scrapattack.screens.ScrapAttackGameOver;
   import com.miniclip.scrapattack.screens.ScrapAttackGameScreen;
   import com.miniclip.scrapattack.screens.ScrapAttackMainMenu;
   import com.miniclip.scrapattack.screens.TopLayerClass;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import com.miniclip.scrapattack.utils.YoMeLoader;
   import flash.display.StageScaleMode;
   import flash.events.Event;
   import flash.system.Capabilities;
   
   [SWF(width="600",height="600",backgroundColor="#000000",frameRate="60")]
   public class Main extends ScreenContainer
   {
      
      public static const VERSION:String = "v1.0.9";
      
      private var _scrapAttackAudio:ScrapAttackAudio;
      
      private var _wavesURL:String;
      
      public function Main()
      {
         super();
         gameInfo.shortName = "robo-rampage";
         _backgroundColor = 0;
      }
      
      public static function trackData(param1:String, param2:Object = null) : void
      {
         MiniclipGameManager.services.trackData("Miniclip/Games/RoboRampage/" + param1 + "/","",param2,false);
      }
      
      override protected function init() : void
      {
         var _loc4_:YoMeLoader = null;
         stage.scaleMode = StageScaleMode.NO_SCALE;
         this._wavesURL = "assets/waves.json";
         if(this.getFlashVars().wave)
         {
            this._wavesURL = this.getFlashVars().wave;
         }
         this._scrapAttackAudio = new ScrapAttackAudio();
         var _loc1_:String = absoluteURI("");
         var _loc2_:Boolean = _loc1_.indexOf("http://facebook.beta.cms.miniclip.com/") != -1;
         var _loc3_:Boolean = _loc1_.indexOf("http://apps.fb.miniclip.com/") != -1;
         if(Capabilities.playerType != "StandAlone")
         {
            _loc4_ = new YoMeLoader(stage);
            _loc4_.addEventListener(Event.COMPLETE,this.handleYoMeLoaded);
            if(Boolean(MiniclipGameManager.player.isAlreadyLoggedIn()) && _loc3_ == false && _loc2_ == false)
            {
               _loc4_.load(MiniclipGameManager.services.userDetails.id);
            }
            else
            {
               _loc4_.load(1);
            }
         }
         var _loc5_:TopLayerClass = new TopLayerClass(this._scrapAttackAudio);
         _topLayer = _loc5_;
         addChild(_topLayer);
         addScreen("LoadingScreen",new BaseScreen(this,LoadingScreen));
         addScreen("MainMenu",new ScrapAttackMainMenu(this,this._scrapAttackAudio,_loc4_));
         addScreen("CreditsScreen",new BaseScreen(this,CreditsScreen));
         addScreen("Highscores",new Highscores(this,LoadingScreen));
         addScreen("GameOver",new ScrapAttackGameOver(this,this._scrapAttackAudio,GameOverScreen));
         if(Capabilities.playerType != "StandAlone")
         {
            this.showScreen("LoadingScreen");
         }
         else
         {
            addScreen("GameScreen",new ScrapAttackGameScreen(this,this._scrapAttackAudio,_loc4_,this._wavesURL));
            this.showScreen("MainMenu");
         }
      }
      
      override public function showScreen(param1:String) : void
      {
         super.showScreen(param1);
         if(param1 == "GameScreen")
         {
            _topLayer.miniclipButtonEnabled = false;
         }
         else
         {
            _topLayer.miniclipButtonEnabled = true;
         }
      }
      
      private function handleYoMeLoaded(param1:Event) : void
      {
         var _loc2_:YoMeLoader = param1.target as YoMeLoader;
         addScreen("GameScreen",new ScrapAttackGameScreen(this,this._scrapAttackAudio,_loc2_,this._wavesURL));
         this.showScreen("MainMenu");
      }
      
      private function getFlashVars() : Object
      {
         if(!stage)
         {
            return new Object();
         }
         return stage.loaderInfo.parameters as Object;
      }
   }
}

import assets.audio.TitleTheme;

TitleTheme;

