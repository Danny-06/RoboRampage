package com.miniclip.gameutils.gamemenus
{
   import com.miniclip.MiniclipGameManager;
   import com.miniclip.events.HighscoreEvent;
   import com.miniclip.gameutils.gamemenus.gfx.HighscoresGfx;
   import flash.display.SimpleButton;
   import flash.events.MouseEvent;
   
   public class Highscores extends BaseScreen
   {
      
      public function Highscores(param1:ScreenContainer, param2:Class = null)
      {
         if(!param2)
         {
            param2 = HighscoresGfx;
         }
         super(param1,param2);
         if(MiniclipGameManager.services)
         {
            MiniclipGameManager.services.addEventListener(HighscoreEvent.CLOSE,this.handleHSBClosed);
         }
      }
      
      override protected function initGFX() : void
      {
         var _loc1_:SimpleButton = null;
         super.initGFX();
         if(_gfx)
         {
            _loc1_ = _gfx.getChildByName("btnBack") as SimpleButton;
            if(_loc1_)
            {
               _loc1_.addEventListener(MouseEvent.CLICK,handleClickBack);
            }
         }
      }
      
      private function handleHSBClosed(param1:HighscoreEvent) : void
      {
         _container.goToScreen("MainMenu");
      }
      
      public function saveScore(param1:int, param2:int = 0) : void
      {
         MiniclipGameManager.services.saveHighscore(param1,param2);
         super.show();
      }
      
      public function showHighscores(param1:int = 0) : void
      {
         MiniclipGameManager.services.showHighscores(param1);
         super.show();
      }
   }
}

