package com.miniclip.scrapattack.utils
{
   import flash.net.SharedObject;
   
   public class PersistencyManager
   {
      
      private var _lso:SharedObject;
      
      public function PersistencyManager()
      {
         super();
         this._lso = SharedObject.getLocal("RoboRampage");
      }
      
      public function getPlayCount() : uint
      {
         if(!this._lso.data.playCount)
         {
            this._lso.data.playCount = 0;
         }
         return uint(this._lso.data.playCount);
      }
      
      public function setPlayCount(param1:uint) : uint
      {
         this._lso.data.playCount = param1;
         return param1;
      }
      
      public function incrementPlayCount() : uint
      {
         if(!this._lso.data.playCount)
         {
            this._lso.data.playCount = 0;
         }
         ++this._lso.data.playCount;
         return uint(this._lso.data.playCount);
      }
   }
}

