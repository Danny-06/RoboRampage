package com.miniclip.scrapattack.sound
{
   import flash.media.Sound;
   
   public class SoundEntity
   {
      
      private var _sound:Sound;
      
      private var _properties:SoundProperties;
      
      public function SoundEntity(param1:Sound, param2:SoundProperties)
      {
         super();
         if(param1 == null)
         {
            throw new ArgumentError("Sound has to be instantiated!");
         }
         this._sound = param1;
         this._properties = param2;
      }
      
      public function get sound() : Sound
      {
         return this._sound;
      }
      
      public function get properties() : SoundProperties
      {
         return this._properties;
      }
   }
}

