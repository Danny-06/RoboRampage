package com.miniclip.scrapattack.screens
{
   import assets.TopLayer;
   import com.miniclip.scrapattack.hud.Button;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import flash.display.MovieClip;
   import flash.events.MouseEvent;
   import flash.net.URLRequest;
   import flash.net.navigateToURL;
   
   public class TopLayerClass extends TopLayer
   {
      
      private var _scrapAttackAudio:ScrapAttackAudio;
      
      private var _audio:Button;
      
      private var _miniclip:MovieClip;
      
      private var _miniclipEnabled:Boolean;
      
      public function TopLayerClass(param1:ScrapAttackAudio)
      {
         super();
         this._scrapAttackAudio = param1;
         this._audio = new Button(getChildByName("buttonAudio") as MovieClip,2,1);
         this._audio.addEventListener(MouseEvent.CLICK,this.handleAudioClicked);
         this._miniclip = getChildByName("miniclip") as MovieClip;
         this._miniclipEnabled = false;
         this.miniclipButtonEnabled = true;
      }
      
      public function set miniclipButtonEnabled(param1:Boolean) : void
      {
         if(!this._miniclipEnabled && param1)
         {
            this._miniclip.buttonMode = true;
            this._miniclip.useHandCursor = true;
            this._miniclip.addEventListener(MouseEvent.CLICK,this.handleMiniclipClicked);
            this._miniclipEnabled = true;
         }
         else if(this._miniclipEnabled && !param1)
         {
            this._miniclip.buttonMode = false;
            this._miniclip.useHandCursor = false;
            this._miniclip.removeEventListener(MouseEvent.CLICK,this.handleMiniclipClicked);
            this._miniclipEnabled = false;
         }
      }
      
      private function handleAudioClicked(param1:MouseEvent) : void
      {
         this._audio.state = !this._audio.state;
         this._scrapAttackAudio.setVolume(this._audio.state ? 0 : 1);
      }
      
      private function handleMiniclipClicked(param1:MouseEvent) : void
      {
         var event:MouseEvent = param1;
         var url:String = "http://www.miniclip.com/";
         var request:URLRequest = new URLRequest(url);
         try
         {
            navigateToURL(request,"_blank");
         }
         catch(e:Error)
         {
         }
      }
   }
}

