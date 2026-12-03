package com.miniclip.scrapattack.sound
{
   import com.miniclip.scrapattack.sound.soundpools.SoundPool;
   
   public class SoundManager
   {
      
      private var _volume:Number = 1;
      
      private var _isPaused:Boolean = false;
      
      private var _soundPools:Vector.<SoundPool>;
      
      public function SoundManager()
      {
         super();
         this._soundPools = new Vector.<SoundPool>();
      }
      
      public function addSoundPool(param1:SoundPool) : void
      {
         param1.setVolume(this._volume);
         this._soundPools.push(param1);
      }
      
      public function setVolume(param1:Number) : void
      {
         this._volume = param1;
         if(this._isPaused)
         {
            return;
         }
         var _loc2_:int = 0;
         while(_loc2_ < this._soundPools.length)
         {
            this._soundPools[_loc2_].setVolume(this._volume);
            _loc2_++;
         }
      }
      
      public function stopAll() : void
      {
         var _loc1_:int = 0;
         while(_loc1_ < this._soundPools.length)
         {
            this._soundPools[_loc1_].stopAll();
            _loc1_++;
         }
      }
      
      public function pause(param1:Boolean) : void
      {
         if(this._isPaused == param1)
         {
            return;
         }
         this._isPaused = param1;
         var _loc2_:int = 0;
         while(_loc2_ < this._soundPools.length)
         {
            this._soundPools[_loc2_].pause(param1);
            _loc2_++;
         }
      }
   }
}

