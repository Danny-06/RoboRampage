package com.miniclip.scrapattack.screens
{
   import assets.MainMenuScreen;
   import com.miniclip.gameutils.gamemenus.MainMenu;
   import com.miniclip.gameutils.gamemenus.ScreenContainer;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import com.miniclip.scrapattack.utils.YoMeLoader;
   import flash.display.Bitmap;
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.events.MouseEvent;
   import flash.net.URLRequest;
   import flash.net.navigateToURL;
   import flash.text.TextField;
   
   public class ScrapAttackMainMenu extends MainMenu
   {
      
      private var _scrapAttackAudio:ScrapAttackAudio;
      
      private var _yomeLoader:YoMeLoader;
      
      private var _robome:MovieClip;
      
      private var _ship:Sprite;
      
      private var _cycle:Number = 0;
      
      private var _playButtonClickCount:uint;
      
      public function ScrapAttackMainMenu(param1:ScreenContainer, param2:ScrapAttackAudio, param3:YoMeLoader)
      {
         super(param1,MainMenuScreen);
         this._scrapAttackAudio = param2;
         this._yomeLoader = param3;
         this._playButtonClickCount = 0;
         Main.trackData("MainMenu");
      }
      
      override public function show() : void
      {
         super.show();
         this._scrapAttackAudio.play(ScrapAttackAudio.TITLE_THEME);
         this.initMenu();
      }
      
      private function initMenu() : void
      {
         var _loc7_:Bitmap = null;
         this._robome = _gfx.getChildByName("robome") as MovieClip;
         this._robome.gotoAndStop(1);
         this._robome.mouseEnabled = false;
         var _loc1_:MovieClip = this._robome.getChildByName("yome") as MovieClip;
         if(_loc1_ != null && this._yomeLoader != null && this._yomeLoader.bitmap != null)
         {
            _loc7_ = new Bitmap(this._yomeLoader.bitmap.bitmapData);
            if(_loc7_ != null)
            {
               _loc7_.width = _loc1_.width / 2;
               _loc7_.height = _loc1_.height / 2;
               _loc7_.x -= _loc7_.width / 2;
               _loc7_.y -= _loc7_.height / 2;
               _loc1_.addChild(_loc7_);
            }
         }
         this._ship = _gfx.getChildByName("dropship") as Sprite;
         var _loc2_:SimpleButton = _gfx.getChildByName("btnPlayAnimation") as SimpleButton;
         _loc2_.addEventListener(MouseEvent.CLICK,this.handleClickPlayAnimation);
         var _loc3_:SimpleButton = _gfx.getChildByName("btnCredits") as SimpleButton;
         _loc3_.addEventListener(MouseEvent.CLICK,this.handleClickCredits);
         var _loc4_:SimpleButton = _gfx.getChildByName("btnPlayMoreGames") as SimpleButton;
         _loc4_.addEventListener(MouseEvent.CLICK,this.handleClickMoreGames);
         var _loc5_:SimpleButton = _gfx.getChildByName("btnDownloadWallpapers") as SimpleButton;
         _loc5_.addEventListener(MouseEvent.CLICK,this.handleClickDownloads);
         var _loc6_:TextField = (this._ship.getChildByName("mcVersion") as MovieClip).getChildByName("txtVersion") as TextField;
         if(_loc6_)
         {
            _loc6_.text = Main.VERSION;
         }
         _loc6_.x -= 20;
         addEventListener(Event.ENTER_FRAME,this.handleEnterFrame);
      }
      
      private function handleEnterFrame(param1:Event) : void
      {
         var _loc2_:Number = NaN;
         if(this._robome.currentFrame == this._robome.totalFrames)
         {
            this._robome.stop();
            _container.startGame();
            removeEventListener(Event.ENTER_FRAME,this.handleEnterFrame);
         }
         else
         {
            _loc2_ = Math.sin(this._cycle);
            if(this._robome.currentFrame < 72)
            {
               this._robome.y = -33 - _loc2_ * 3;
            }
            this._ship.y = -33 - _loc2_ * 3;
            this._cycle += Math.PI / 48;
            if(this._cycle == Math.PI * 2)
            {
               this._cycle = 0;
            }
         }
      }
      
      private function handleClickPlayAnimation(param1:MouseEvent) : void
      {
         var _loc2_:String = this._playButtonClickCount == 0 ? "PlayButton" : "ReplayButton";
         Main.trackData(_loc2_);
         ++this._playButtonClickCount;
         this._robome.play();
         this._scrapAttackAudio.play(ScrapAttackAudio.PLAY);
      }
      
      private function handleClickDownloads(param1:MouseEvent) : void
      {
         Main.trackData("WallpaperButton");
         navigateToURL(new URLRequest("http://www.miniclip.com/games/robo-rampage/en/RoboRampageWallpapers.zip"),"_blank");
      }
      
      private function handleClickCredits(param1:MouseEvent) : void
      {
         _container.goToScreen("CreditsScreen");
      }
      
      private function handleClickMoreGames(param1:MouseEvent) : void
      {
         var _loc2_:URLRequest = new URLRequest("http://www.miniclip.com/");
         navigateToURL(_loc2_,"_blank");
      }
   }
}

