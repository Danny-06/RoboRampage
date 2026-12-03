package com.miniclip.scrapattack.sound.soundpools
{
   import com.miniclip.scrapattack.sound.SoundEntity;
   import com.miniclip.scrapattack.sound.SoundPlaying;
   import fl.transitions.Tween;
   import fl.transitions.TweenEvent;
   import fl.transitions.easing.Regular;
   import flash.utils.Dictionary;
   
   public class CrossFadingPool extends SoundPool
   {
      
      private var _crossFadeTime:Number;
      
      private var _activeTweens:Dictionary;
      
      public function CrossFadingPool(param1:Number = 2)
      {
         super();
         this._crossFadeTime = param1;
         this._activeTweens = new Dictionary();
      }
      
      override public function play(param1:String, param2:Number = -1) : void
      {
         var _loc4_:int = 0;
         var _loc5_:SoundPlaying = null;
         var _loc3_:SoundEntity = getSoundEntity(param1);
         if(_loc3_ == null)
         {
            _cachedPlayRequests[param1] = true;
            return;
         }
         _loc4_ = 0;
         while(_loc4_ < _playingSounds.length)
         {
            _loc5_ = _playingSounds[_loc4_] as SoundPlaying;
            if(_loc5_.soundEntity.properties.name == param1)
            {
               return;
            }
            _loc4_++;
         }
         _loc4_ = 0;
         while(_loc4_ < _playingSounds.length)
         {
            _loc5_ = _playingSounds[_loc4_] as SoundPlaying;
            this.addTween(_loc5_,_loc5_.volume * _volume,0,this.handleTweenFadeOut);
            _loc4_++;
         }
         var _loc6_:SoundPlaying = playSoundInfo(_loc3_,param2);
         if(_loc6_ == null)
         {
            return;
         }
         _loc6_.volume = 0;
         this.addTween(_loc6_,0,_loc3_.properties.volume * _volume,this.handleTweenFadeIn);
      }
      
      private function addTween(param1:SoundPlaying, param2:Number, param3:Number, param4:Function) : void
      {
         var _loc5_:Tween = this._activeTweens[param1.soundEntity];
         if(_loc5_ != null)
         {
            _loc5_.stop();
            param2 = param1.volume;
         }
         var _loc6_:Tween = new Tween(param1,"volume",Regular.easeOut,param2,param3,this._crossFadeTime,true);
         _loc6_.addEventListener(TweenEvent.MOTION_STOP,param4,false,0,true);
         this._activeTweens[param1.soundEntity] = _loc6_;
      }
      
      private function removeTween(param1:Tween) : void
      {
         var _loc2_:SoundPlaying = param1.obj as SoundPlaying;
         delete this._activeTweens[_loc2_.soundEntity];
      }
      
      private function handleTweenFadeIn(param1:TweenEvent) : void
      {
         var _loc2_:Tween = param1.target as Tween;
         _loc2_.removeEventListener(TweenEvent.MOTION_STOP,this.handleTweenFadeIn);
         var _loc3_:SoundPlaying = (param1.target as Tween).obj as SoundPlaying;
         this.removeTween(param1.target as Tween);
      }
      
      private function handleTweenFadeOut(param1:TweenEvent) : void
      {
         var _loc2_:Tween = param1.target as Tween;
         _loc2_.removeEventListener(TweenEvent.MOTION_STOP,this.handleTweenFadeOut);
         var _loc3_:SoundPlaying = _loc2_.obj as SoundPlaying;
         this.removeTween(_loc2_);
         removeSoundPlaying(_loc3_);
      }
      
      override public function setVolume(param1:Number) : void
      {
         var _loc2_:Object = null;
         var _loc3_:Tween = null;
         var _loc4_:SoundEntity = null;
         for(_loc2_ in this._activeTweens)
         {
            _loc3_ = this._activeTweens[_loc2_];
            _loc4_ = _loc2_ as SoundEntity;
            _loc3_.obj[_loc3_.prop] = _loc3_.finish;
            _loc3_.stop();
         }
         super.setVolume(param1);
      }
      
      override public function stopAll() : void
      {
         var _loc2_:SoundPlaying = null;
         var _loc1_:int = 0;
         while(_loc1_ < _playingSounds.length)
         {
            _loc2_ = _playingSounds[_loc1_] as SoundPlaying;
            this.addTween(_loc2_,_loc2_.volume * _volume,0,this.handleTweenFadeOut);
            _loc1_++;
         }
      }
      
      override public function stop(param1:String) : void
      {
         this.stopAll();
      }
   }
}

