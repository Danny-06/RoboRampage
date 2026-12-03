package com.miniclip.gameutils.gamemenus
{
   import com.miniclip.gameutils.gamemenus.gfx.GameOverGfx;
   import flash.display.SimpleButton;
   import flash.events.MouseEvent;
   
   public class GameOver extends BaseScreen
   {
      
      public function GameOver(param1:ScreenContainer, param2:Class = null, param3:Class = null)
      {
         if(!param2)
         {
            param2 = GameOverGfx;
         }
         super(param1,param2,param3);
      }
      
      override protected function initGFX() : void
      {
         var _loc1_:SimpleButton = _gfx.getChildByName("btnBack") as SimpleButton;
         if(_loc1_)
         {
            _loc1_.addEventListener(MouseEvent.CLICK,handleClickBack);
         }
      }
   }
}

