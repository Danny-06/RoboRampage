package com.miniclip.scrapattack.sound
{
   import com.miniclip.scrapattack.utils.ClassUtil;
   import flash.events.ErrorEvent;
   import flash.events.Event;
   import flash.events.EventDispatcher;
   import flash.events.IOErrorEvent;
   import flash.media.Sound;
   
   public class SoundLoader extends EventDispatcher
   {
      
      private var _properties:SoundProperties;
      
      private var _sound:Sound;
      
      private var _soundEntity:SoundEntity;
      
      public function SoundLoader(param1:SoundProperties)
      {
         super();
         this._properties = param1;
      }
      
      public function load() : void
      {
         this._sound = new Sound();
         this._sound.addEventListener(Event.COMPLETE,this.handleSoundLoaded);
         this._sound.addEventListener(IOErrorEvent.IO_ERROR,this.handleError);
         this._sound.addEventListener(ErrorEvent.ERROR,this.handleError,true);
         this.loadFromLibrary();
      }
      
      private function loadFromLibrary() : void
      {
         this._sound = ClassUtil.getInstance(this._properties.className) as Sound;
         if(this._sound != null)
         {
            this._soundEntity = new SoundEntity(this._sound,this._properties);
            dispatchEvent(new Event(Event.COMPLETE));
            return;
         }
         dispatchEvent(new ErrorEvent(ErrorEvent.ERROR));
      }
      
      private function handleSoundLoaded(param1:Event) : void
      {
         this._soundEntity = new SoundEntity(this._sound,this._properties);
         dispatchEvent(new Event(Event.COMPLETE));
      }
      
      private function handleError(param1:Event) : void
      {
         this.loadFromLibrary();
      }
      
      public function get soundEntity() : SoundEntity
      {
         return this._soundEntity;
      }
      
      public function get properties() : SoundProperties
      {
         return this._properties;
      }
   }
}

