package com.miniclip.scrapattack.particles.core
{
   import flash.events.Event;
   
   public class EmitterManager
   {
      
      private var _emitters:Vector.<Emitter>;
      
      private var _enabled:Boolean = true;
      
      public function EmitterManager()
      {
         super();
         this._emitters = new Vector.<Emitter>();
      }
      
      public function addEmitter(param1:Emitter) : void
      {
         if(!this._enabled)
         {
            return;
         }
         this._emitters.push(param1);
         param1.addEventListener(Event.COMPLETE,this.handleEmitterComplete);
      }
      
      public function removeEmitter(param1:Emitter) : Boolean
      {
         var _loc2_:int = int(this._emitters.length);
         var _loc3_:int = 0;
         while(_loc3_ < _loc2_)
         {
            if(this._emitters[_loc3_].id == param1.id)
            {
               this._emitters.splice(_loc3_,1);
               return true;
            }
            _loc3_++;
         }
         return false;
      }
      
      public function update() : void
      {
         var _loc1_:Vector.<Emitter> = null;
         if(!this._enabled)
         {
            return;
         }
         _loc1_ = this._emitters.concat();
         var _loc2_:int = int(_loc1_.length);
         var _loc3_:int = 0;
         while(_loc3_ < _loc2_)
         {
            _loc1_[_loc3_].update();
            _loc3_++;
         }
      }
      
      private function handleEmitterComplete(param1:Event) : void
      {
         var _loc2_:Emitter = param1.target as Emitter;
         _loc2_.removeEventListener(Event.COMPLETE,this.handleEmitterComplete);
         this.removeEmitter(_loc2_);
      }
      
      public function set enabled(param1:Boolean) : void
      {
         this._enabled = param1;
      }
      
      public function get enabled() : Boolean
      {
         return this._enabled;
      }
      
      private function debugCount(param1:Class) : int
      {
         var _loc2_:int = 0;
         var _loc3_:int = int(this._emitters.length);
         var _loc4_:int = 0;
         while(_loc4_ < _loc3_)
         {
            if(this._emitters[_loc4_] is param1)
            {
               _loc2_++;
            }
            _loc4_++;
         }
         return _loc2_;
      }
   }
}

