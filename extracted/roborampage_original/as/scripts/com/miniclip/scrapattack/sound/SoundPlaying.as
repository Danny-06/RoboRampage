package com.miniclip.scrapattack.sound
{
   import flash.events.Event;
   import flash.events.EventDispatcher;
   import flash.media.SoundChannel;
   import flash.media.SoundTransform;
   
   public class SoundPlaying extends EventDispatcher
   {
      
      private var _soundEntity:SoundEntity;
      
      private var _soundChannel:SoundChannel = null;
      
      private var _isPlaying:Boolean;
      
      public function SoundPlaying(param1:SoundEntity, param2:SoundChannel)
      {
         super();
         this._soundEntity = param1;
         this.setSoundChannel(param2);
         this._soundChannel.addEventListener(Event.SOUND_COMPLETE,this.handleSoundComplete,false,0,true);
         this._isPlaying = true;
      }
      
      public function stop() : void
      {
         this._soundChannel.stop();
         this._soundChannel.removeEventListener(Event.SOUND_COMPLETE,this.handleSoundComplete);
         this._isPlaying = false;
      }
      
      private function handleSoundComplete(param1:Event) : void
      {
         this.stop();
         dispatchEvent(new Event(Event.COMPLETE));
      }
      
      public function get isPlaying() : Boolean
      {
         return this._isPlaying;
      }
      
      public function set volume(param1:Number) : void
      {
         var _loc2_:SoundTransform = this._soundChannel.soundTransform;
         _loc2_.volume = param1;
         this._soundChannel.soundTransform = _loc2_;
      }
      
      public function get volume() : Number
      {
         return this._soundChannel.soundTransform.volume;
      }
      
      public function setSoundChannel(param1:SoundChannel) : void
      {
         this._soundChannel = param1;
      }
      
      public function get soundEntity() : SoundEntity
      {
         return this._soundEntity;
      }
      
      public function getSoundChannel() : SoundChannel
      {
         return this._soundChannel;
      }
   }
}

