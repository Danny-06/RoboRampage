package com.miniclip.scrapattack.screens
{
   import com.miniclip.gameutils.gamemenus.GameOver;
   import com.miniclip.gameutils.gamemenus.ScreenContainer;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import flash.events.KeyboardEvent;
   
   public class ScrapAttackGameOver extends GameOver
   {
      
      private var _scrapAttackAudio:ScrapAttackAudio;
      
      public function ScrapAttackGameOver(param1:ScreenContainer, param2:ScrapAttackAudio, param3:Class = null, param4:Class = null)
      {
         super(param1,param3,param4);
         this._scrapAttackAudio = param2;
      }
      
      override public function show() : void
      {
         super.show();
         this._scrapAttackAudio.play(ScrapAttackAudio.GAME_OVER_THEME);
      }
      
      override protected function onKeyPressed(param1:KeyboardEvent = null) : void
      {
         super.onKeyPressed(param1);
         _container.goToScreen("MainMenu");
      }
   }
}

