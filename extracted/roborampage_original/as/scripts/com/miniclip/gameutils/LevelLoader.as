package com.miniclip.gameutils
{
   import com.miniclip.gamemanager.absoluteURI;
   import com.miniclip.serialization.json.JSON;
   import flash.events.Event;
   import flash.events.EventDispatcher;
   import flash.events.ProgressEvent;
   import flash.net.URLLoader;
   import flash.net.URLRequest;
   import flash.system.ApplicationDomain;
   
   public class LevelLoader extends EventDispatcher
   {
      
      protected var _loaded:Boolean;
      
      protected var _levelData:Object;
      
      private var _assetLoader:AssetLoader;
      
      public function LevelLoader(param1:ApplicationDomain = null)
      {
         super();
         this._assetLoader = new AssetLoader(param1);
      }
      
      public function load(param1:String) : void
      {
         if(!param1)
         {
            return;
         }
         this.loadLevelData(param1);
      }
      
      protected function handleAssetsLoaded(param1:Event) : void
      {
         if(param1)
         {
            param1.target.removeEventListener(Event.COMPLETE,this.handleAssetsLoaded);
         }
         this.notifyCompleteEvent();
      }
      
      protected function notifyCompleteEvent() : void
      {
         this._loaded = true;
         dispatchEvent(new Event(Event.COMPLETE));
      }
      
      private function loadLevelData(param1:String) : void
      {
         var _loc2_:URLLoader = new URLLoader();
         _loc2_.addEventListener(Event.COMPLETE,this.handleLevelDataLoaded);
         _loc2_.load(new URLRequest(absoluteURI(param1)));
      }
      
      private function loadAssets(param1:Array) : Boolean
      {
         this._assetLoader.addEventListener(Event.COMPLETE,this.handleAssetsLoaded);
         this._assetLoader.addEventListener(ProgressEvent.PROGRESS,this.handleAssetsProgress);
         return this._assetLoader.load(param1);
      }
      
      private function handleLevelDataLoaded(param1:Event) : void
      {
         if(param1)
         {
            param1.target.removeEventListener(Event.COMPLETE,this.handleLevelDataLoaded);
         }
         var _loc2_:String = param1.target.data;
         this._levelData = com.miniclip.serialization.json.JSON.decode(_loc2_);
         var _loc3_:Array = this._levelData.assets;
         var _loc4_:Boolean = false;
         if(_loc3_.length > 0)
         {
            _loc4_ = this.loadAssets(_loc3_);
         }
         if(!_loc4_)
         {
            this.notifyCompleteEvent();
         }
      }
      
      private function handleAssetsProgress(param1:ProgressEvent) : void
      {
         var _loc2_:AssetLoader = param1.target as AssetLoader;
         dispatchEvent(new Event(ProgressEvent.PROGRESS));
      }
      
      public function get loaded() : Boolean
      {
         return this._loaded;
      }
      
      public function get levelData() : Object
      {
         return this._levelData;
      }
      
      public function get bytesLoaded() : Number
      {
         return this._assetLoader.bytesLoaded;
      }
      
      public function get bytesTotal() : Number
      {
         return this._assetLoader.bytesTotal;
      }
      
      public function get percentageLoaded() : Number
      {
         if(this._assetLoader.bytesTotal <= 0)
         {
            return 0;
         }
         return Math.floor(100 * this._assetLoader.bytesLoaded / this._assetLoader.bytesTotal);
      }
   }
}

