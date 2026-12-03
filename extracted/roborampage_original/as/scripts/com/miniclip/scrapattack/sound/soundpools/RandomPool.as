package com.miniclip.scrapattack.sound.soundpools
{
   import com.miniclip.scrapattack.sound.SoundEntity;
   import com.miniclip.scrapattack.sound.SoundPlaying;
   
   public class RandomPool extends SoundPool
   {
      
      private var _minInterval:int;
      
      private var _lastPlay:Number;
      
      public function RandomPool(param1:int = 0)
      {
         super();
         this._minInterval = param1;
         this._lastPlay = new Date().getTime();
      }
      
      override public function play(param1:String, param2:Number = -1) : void
      {
         var _loc4_:String = null;
         var _loc5_:int = 0;
         var _loc6_:int = 0;
         var _loc7_:String = null;
         var _loc11_:Number = NaN;
         var _loc12_:SoundPlaying = null;
         if(this._minInterval > 0)
         {
            _loc11_ = new Date().getTime();
            if(_loc11_ - this._lastPlay < this._minInterval)
            {
               return;
            }
            this._lastPlay = _loc11_;
         }
         var _loc3_:int = 0;
         for(param1 in _soundEntities)
         {
            _loc3_++;
         }
         _loc4_ = null;
         _loc5_ = Math.floor(Math.random() * _loc3_);
         _loc6_ = 0;
         for(_loc7_ in _soundEntities)
         {
            if(_loc6_ == _loc5_)
            {
               _loc4_ = _loc7_;
               break;
            }
            _loc6_++;
         }
         if(_loc4_ == null)
         {
            return;
         }
         var _loc8_:SoundEntity = getSoundEntity(_loc4_);
         if(_loc8_ == null)
         {
            return;
         }
         var _loc9_:Vector.<SoundPlaying> = getSoundsPlaying(param1);
         _loc6_ = 0;
         while(_loc6_ < _loc9_.length)
         {
            _loc12_ = _loc9_[_loc6_] as SoundPlaying;
            _loc12_.stop();
            removeSoundPlaying(_loc12_);
            _loc6_++;
         }
         var _loc10_:SoundPlaying = playSoundInfo(_loc8_,param2);
      }
   }
}

