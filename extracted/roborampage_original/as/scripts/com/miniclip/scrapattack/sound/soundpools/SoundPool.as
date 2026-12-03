package com.miniclip.scrapattack.sound.soundpools
{
   import com.miniclip.scrapattack.sound.SoundEntity;
   import com.miniclip.scrapattack.sound.SoundLoader;
   import com.miniclip.scrapattack.sound.SoundPlaying;
   import com.miniclip.scrapattack.sound.SoundProperties;
   import flash.events.ErrorEvent;
   import flash.events.Event;
   import flash.media.SoundChannel;
   import flash.media.SoundTransform;
   import flash.utils.Dictionary;
   
   public class SoundPool
   {
      
      protected var _soundEntities:Dictionary;
      
      protected var _playingSounds:Vector.<SoundPlaying>;
      
      protected var _cachedPlayRequests:Dictionary;
      
      protected var _volume:Number = 1;
      
      protected var _isPaused:Boolean = false;
      
      private var _unpausedVolume:Number;
      
      public function SoundPool()
      {
         super();
         this._soundEntities = new Dictionary(true);
         this._playingSounds = new Vector.<SoundPlaying>();
         this._cachedPlayRequests = new Dictionary();
      }
      
      public function loadSound(param1:SoundProperties) : void
      {
         var _loc2_:SoundLoader = new SoundLoader(param1);
         _loc2_.addEventListener(Event.COMPLETE,this.handleSoundLoaded,false,0,true);
         _loc2_.addEventListener(ErrorEvent.ERROR,this.handleSoundLoadError,false,0,true);
         _loc2_.load();
      }
      
      protected function addSoundEntity(param1:SoundEntity) : void
      {
         this._soundEntities[param1.properties.name] = param1;
      }
      
      public function getSoundEntity(param1:String) : SoundEntity
      {
         return this._soundEntities[param1];
      }
      
      public function play(param1:String, param2:Number = -1) : void
      {
         var _loc3_:SoundEntity = this.getSoundEntity(param1);
         if(_loc3_ == null)
         {
            this._cachedPlayRequests[param1] = true;
            return;
         }
         this.playSoundInfo(_loc3_,param2);
      }
      
      public function stop(param1:String) : void
      {
         var _loc4_:SoundPlaying = null;
         var _loc2_:Vector.<SoundPlaying> = this._playingSounds.concat();
         var _loc3_:int = 0;
         while(_loc3_ < _loc2_.length)
         {
            _loc4_ = _loc2_[_loc3_];
            if(_loc4_.soundEntity.properties.name == param1)
            {
               _loc4_.stop();
               this.removeSoundPlaying(_loc4_);
            }
            _loc3_++;
         }
      }
      
      protected function playSoundInfo(param1:SoundEntity, param2:Number = -1) : SoundPlaying
      {
         var _loc3_:SoundTransform = new SoundTransform(param1.properties.volume * this._volume);
         param2 = param2 == -1 ? param1.properties.position : param2;
         var _loc4_:SoundChannel = param1.sound.play(param2,param1.properties.loop ? 16777215 : 0,_loc3_);
         if(_loc4_ == null)
         {
            return null;
         }
         var _loc5_:SoundPlaying = new SoundPlaying(param1,_loc4_);
         this.addSoundPlaying(_loc5_);
         return _loc5_;
      }
      
      private function handleSoundLoaded(param1:Event) : void
      {
         var _loc2_:SoundLoader = param1.target as SoundLoader;
         _loc2_.removeEventListener(Event.COMPLETE,this.handleSoundLoaded);
         this.addSoundEntity(_loc2_.soundEntity);
         var _loc3_:String = _loc2_.properties.name;
         if(this._cachedPlayRequests[_loc3_] == true)
         {
            this.play(_loc3_);
            this._cachedPlayRequests[_loc3_] = null;
            delete this._cachedPlayRequests[_loc3_];
         }
      }
      
      private function handleSoundLoadError(param1:ErrorEvent) : void
      {
         var _loc2_:SoundLoader = param1.currentTarget as SoundLoader;
         var _loc3_:String = _loc2_.properties.name;
         if(this._cachedPlayRequests[_loc3_] == true)
         {
            this._cachedPlayRequests[_loc3_] = null;
            delete this._cachedPlayRequests[_loc3_];
         }
      }
      
      private function handleSoundPlayingComplete(param1:Event) : void
      {
         var _loc2_:SoundPlaying = param1.target as SoundPlaying;
         this.removeSoundPlaying(_loc2_);
      }
      
      public function setVolume(param1:Number) : void
      {
         var _loc3_:SoundPlaying = null;
         this._volume = param1;
         var _loc2_:int = 0;
         while(_loc2_ < this._playingSounds.length)
         {
            _loc3_ = this._playingSounds[_loc2_];
            _loc3_.volume = _loc3_.soundEntity.properties.volume * param1;
            _loc2_++;
         }
      }
      
      public function pause(param1:Boolean) : void
      {
         if(this._isPaused == param1)
         {
            return;
         }
         this._isPaused = param1;
         if(param1)
         {
            this._unpausedVolume = this._volume;
            this.setVolume(0);
         }
         else
         {
            this.setVolume(this._unpausedVolume);
         }
      }
      
      public function stopAll() : void
      {
         var _loc3_:SoundPlaying = null;
         var _loc1_:Vector.<SoundPlaying> = this._playingSounds.concat();
         var _loc2_:int = 0;
         while(_loc2_ < _loc1_.length)
         {
            _loc3_ = _loc1_[_loc2_];
            _loc3_.stop();
            this.removeSoundPlaying(_loc3_);
            _loc2_++;
         }
      }
      
      protected function getSoundsPlaying(param1:String) : Vector.<SoundPlaying>
      {
         var _loc4_:SoundPlaying = null;
         var _loc2_:Vector.<SoundPlaying> = new Vector.<SoundPlaying>();
         var _loc3_:int = 0;
         while(_loc3_ < this._playingSounds.length)
         {
            _loc4_ = this._playingSounds[_loc3_] as SoundPlaying;
            if(_loc4_.soundEntity.properties.name == param1)
            {
               _loc2_.push(_loc4_);
            }
            _loc3_++;
         }
         return _loc2_;
      }
      
      protected function addSoundPlaying(param1:SoundPlaying) : void
      {
         param1.addEventListener(Event.COMPLETE,this.handleSoundPlayingComplete,false,0,true);
         this._playingSounds.push(param1);
      }
      
      protected function removeSoundPlaying(param1:SoundPlaying) : Boolean
      {
         var _loc3_:SoundPlaying = null;
         var _loc2_:int = 0;
         while(_loc2_ < this._playingSounds.length)
         {
            _loc3_ = this._playingSounds[_loc2_] as SoundPlaying;
            if(_loc3_ == param1)
            {
               param1.removeEventListener(Event.COMPLETE,this.handleSoundPlayingComplete);
               this._playingSounds.splice(_loc2_,1);
               return true;
            }
            _loc2_++;
         }
         return false;
      }
   }
}

