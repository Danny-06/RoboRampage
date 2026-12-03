package com.miniclip.gameutils.gamemenus.gfx
{
   import flash.display.SimpleButton;
   
   public class MainMenuGfx extends ScreenGfx
   {
      
      public function MainMenuGfx()
      {
         super();
         addTitle("Miniclip - Game Menu");
         var _loc1_:SimpleButton = getButton("btnPlay","PLAY");
         var _loc2_:SimpleButton = getButton("btnRestart","RESTART");
         var _loc3_:SimpleButton = getButton("btnContinue","CONTINUE");
         var _loc4_:SimpleButton = getButton("btnSelectLevel","Select Level");
         var _loc5_:SimpleButton = getButton("btnHighscores","HIGHSCORES");
         var _loc6_:SimpleButton = getButton("btnMiniclip","MINICLIP.COM  (link to www.miniclip.com)");
         var _loc7_:SimpleButton = getButton("btnMoreGames","More Games... (link to www.miniclip.com)");
         var _loc8_:SimpleButton = getButton("btnInstructions","INSTRUCTIONS");
         var _loc9_:SimpleButton = getButton("btnWebmaster","Add this game to your site (link to webmasters)");
         var _loc10_:Number = 60;
         _loc1_.y = _loc10_ + 0;
         _loc2_.y = _loc10_ + 21;
         _loc3_.y = _loc10_ + 42;
         _loc4_.y = _loc10_ + 63;
         _loc5_.y = _loc10_ + 84;
         _loc8_.y = _loc10_ + 105;
         _loc6_.y = _loc10_ + 126;
         _loc7_.y = _loc10_ + 147;
         _loc9_.y = _loc10_ + 168;
         addChild(_loc1_);
         addChild(_loc2_);
         addChild(_loc3_);
         addChild(_loc4_);
         addChild(_loc5_);
         addChild(_loc6_);
         addChild(_loc7_);
         addChild(_loc8_);
         addChild(_loc9_);
      }
   }
}

