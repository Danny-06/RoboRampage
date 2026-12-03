package com.miniclip.gameutils.gamemenus
{
   import com.miniclip.gameutils.gamemenus.gfx.MainMenuGfx;
   import flash.display.SimpleButton;
   import flash.events.MouseEvent;
   import flash.net.URLRequest;
   import flash.net.navigateToURL;
   
   public class MainMenu extends BaseScreen
   {
      
      private var _btnPlay:SimpleButton;
      
      private var _btnRestart:SimpleButton;
      
      private var _btnContinue:SimpleButton;
      
      private var _btnSelectLevel:SimpleButton;
      
      private var _btnHighscores:SimpleButton;
      
      private var _btnInstructions:SimpleButton;
      
      private var _btnMiniclip:SimpleButton;
      
      private var _btnMoreGames:SimpleButton;
      
      private var _btnWebmaster:SimpleButton;
      
      public function MainMenu(param1:ScreenContainer, param2:Class = null, param3:Class = null)
      {
         if(!param2)
         {
            param2 = MainMenuGfx;
         }
         super(param1,param2,param3);
      }
      
      override protected function initGFX() : void
      {
         super.initGFX();
         if(_gfx)
         {
            this._btnPlay = _gfx.getChildByName("btnPlay") as SimpleButton;
            if(this._btnPlay)
            {
               this._btnPlay.addEventListener(MouseEvent.CLICK,this.handleClick,false,0,true);
            }
            this._btnRestart = _gfx.getChildByName("btnRestart") as SimpleButton;
            if(this._btnRestart)
            {
               this._btnRestart.addEventListener(MouseEvent.CLICK,this.handleClick,false,0,true);
            }
            this._btnContinue = _gfx.getChildByName("btnContinue") as SimpleButton;
            if(this._btnContinue)
            {
               this._btnContinue.addEventListener(MouseEvent.CLICK,this.handleClick,false,0,true);
            }
            this._btnSelectLevel = _gfx.getChildByName("btnSelectLevel") as SimpleButton;
            if(this._btnSelectLevel)
            {
               this._btnSelectLevel.addEventListener(MouseEvent.CLICK,this.handleClick,false,0,true);
            }
            this._btnHighscores = _gfx.getChildByName("btnHighscores") as SimpleButton;
            if(this._btnHighscores)
            {
               this._btnHighscores.addEventListener(MouseEvent.CLICK,this.handleClick,false,0,true);
            }
            this._btnMiniclip = _gfx.getChildByName("btnMiniclip") as SimpleButton;
            if(this._btnMiniclip)
            {
               this._btnMiniclip.addEventListener(MouseEvent.CLICK,this.handleClick,false,0,true);
            }
            this._btnMoreGames = _gfx.getChildByName("btnMoreGames") as SimpleButton;
            if(this._btnMoreGames)
            {
               this._btnMoreGames.addEventListener(MouseEvent.CLICK,this.handleClick,false,0,true);
            }
            this._btnInstructions = _gfx.getChildByName("btnInstructions") as SimpleButton;
            if(this._btnInstructions)
            {
               this._btnInstructions.addEventListener(MouseEvent.CLICK,this.handleClick,false,0,true);
            }
            this._btnWebmaster = _gfx.getChildByName("btnWebmaster") as SimpleButton;
            if(this._btnWebmaster)
            {
               this._btnWebmaster.addEventListener(MouseEvent.CLICK,this.handleClick,false,0,true);
            }
         }
      }
      
      private function handleClick(param1:MouseEvent) : void
      {
         var _loc2_:SimpleButton = param1.target as SimpleButton;
         switch(_loc2_.name)
         {
            case "btnInstructions":
               _container.goToScreen("Instructions");
               break;
            case "btnRestart":
            case "btnPlay":
               _container.startGame();
               break;
            case "btnContinue":
               _container.continueGame();
               break;
            case "btnSelectLevel":
               _container.goToScreen("LevelSelector");
               break;
            case "btnMiniclip":
            case "btnMoreGames":
               navigateToURL(new URLRequest("http://www.miniclip.com/"),"_blank");
               break;
            case "btnWebmaster":
               navigateToURL(new URLRequest("http://www.miniclip.com/games/" + _container.gameInfo.shortName + "/en/webmaster.php"),"_blank");
               break;
            case "btnHighscores":
               _container.showHighscores();
         }
      }
   }
}

