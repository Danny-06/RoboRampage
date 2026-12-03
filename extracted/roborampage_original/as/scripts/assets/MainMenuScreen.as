package assets
{
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import flash.display.Sprite;
   import flash.text.TextField;
   
   [Embed(source="/_assets/assets.swf", symbol="symbol186")]
   public dynamic class MainMenuScreen extends Sprite
   {
      
      public var dropship:MovieClip;
      
      public var btnPlayAnimation:SimpleButton;
      
      public var btnPlayMoreGames:SimpleButton;
      
      public var btnDownloadWallpapers:SimpleButton;
      
      public var txtVersion:TextField;
      
      public var robome:MovieClip;
      
      public var btnCredits:SimpleButton;
      
      public var btnHighscores:SimpleButton;
      
      public function MainMenuScreen()
      {
         super();
      }
   }
}

