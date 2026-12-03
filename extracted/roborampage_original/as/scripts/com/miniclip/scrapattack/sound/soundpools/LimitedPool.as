package com.miniclip.scrapattack.sound.soundpools
{
   import com.miniclip.scrapattack.sound.SoundEntity;
   import com.miniclip.scrapattack.sound.SoundPlaying;
   
   public class LimitedPool extends SoundPool
   {
      
      public static const TYPE_REPLACE_OLD_SOUND:int = 1;
      
      public static const TYPE_LEAVE_OLD_SOUND:int = 2;
      
      private var _type:int;
      
      private var _minInterval:int;
      
      private var _lastPlay:Number;
      
      public function LimitedPool(param1:int = 1, param2:int = 0)
      {
         super();
         this._type = param1;
         this._minInterval = param2;
         this._lastPlay = new Date().getTime();
      }
      
      override public function play(param1:String, param2:Number = -1) : void
      {
         var _loc6_:Number = NaN;
         var _loc7_:int = 0;
         var _loc8_:SoundPlaying = null;
         if(this._minInterval > 0)
         {
            _loc6_ = new Date().getTime();
            if(_loc6_ - this._lastPlay < this._minInterval)
            {
               return;
            }
            this._lastPlay = _loc6_;
         }
         var _loc3_:SoundEntity = getSoundEntity(param1);
         if(_loc3_ == null)
         {
            return;
         }
         var _loc4_:Vector.<SoundPlaying> = getSoundsPlaying(param1);
         if(this._type == TYPE_LEAVE_OLD_SOUND)
         {
            if(_loc4_.length > 0)
            {
               return;
            }
         }
         else if(this._type == TYPE_REPLACE_OLD_SOUND)
         {
            _loc7_ = 0;
            while(_loc7_ < _loc4_.length)
            {
               _loc8_ = _loc4_[_loc7_] as SoundPlaying;
               _loc8_.stop();
               removeSoundPlaying(_loc8_);
               _loc7_++;
            }
         }
         var _loc5_:SoundPlaying = playSoundInfo(_loc3_,param2);
      }
   }
}

