package com.miniclip.gameutils.gamemenus
{
   public interface IGameScreen extends IScreen
   {
      
      function startLevel(param1:int) : void;
      
      function get currentLevel() : int;
      
      function get totalScore() : Number;
   }
}

