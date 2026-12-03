package com.miniclip.gameutils
{
   import com.miniclip.gamemanager.absoluteURI;
   import flash.display.Loader;
   import flash.display.LoaderInfo;
   import flash.events.Event;
   import flash.events.EventDispatcher;
   import flash.events.IOErrorEvent;
   import flash.events.ProgressEvent;
   import flash.events.TimerEvent;
   import flash.net.URLRequest;
   import flash.system.ApplicationDomain;
   import flash.system.LoaderContext;
   import flash.system.Security;
   import flash.system.SecurityDomain;
   import flash.utils.Dictionary;
   import flash.utils.Timer;
   
   public class AssetLoader extends EventDispatcher
   {
      
      private var _fileNames:Array = [];
      
      private var _loaders:Array = [];
      
      private var _loadersMeta:Dictionary = new Dictionary(true);
      
      private var _bytesTotal:Number;
      
      private var _bytesLoaded:Number;
      
      private var _appDomain:ApplicationDomain;
      
      private var _secDomain:SecurityDomain;
      
      private var _notificationTimer:Timer;
      
      public function AssetLoader(param1:ApplicationDomain = null)
      {
         super();
         this._appDomain = param1;
         this._secDomain = Security.sandboxType != Security.REMOTE ? null : SecurityDomain.currentDomain;
      }
      
      public function get bytesTotal() : Number
      {
         return this._bytesTotal;
      }
      
      public function get bytesLoaded() : Number
      {
         return this._bytesLoaded;
      }
      
      public function load(param1:*) : Boolean
      {
         var _loc2_:* = undefined;
         if(param1 is Array)
         {
            for each(_loc2_ in param1)
            {
               if(_loc2_ is String)
               {
                  this._fileNames.push(_loc2_);
                  this.loadFile(_loc2_);
               }
            }
         }
         if(param1 is String)
         {
            this._fileNames.push(param1);
            this.loadFile(_loc2_);
         }
         return this._fileNames.length > 0;
      }
      
      private function loadFile(param1:String) : void
      {
         var _loc2_:Loader = new Loader();
         this._loadersMeta[_loc2_] = {
            "ready":false,
            "url":param1
         };
         this._loaders.push(_loc2_);
         _loc2_.contentLoaderInfo.addEventListener(IOErrorEvent.IO_ERROR,this.handleFileError);
         _loc2_.contentLoaderInfo.addEventListener(ProgressEvent.PROGRESS,this.handleFileProgress);
         _loc2_.contentLoaderInfo.addEventListener(Event.COMPLETE,this.handleFileLoaded);
         _loc2_.load(new URLRequest(absoluteURI(param1)),new LoaderContext(false,this._appDomain,this._secDomain));
      }
      
      private function handleFileProgress(param1:ProgressEvent) : void
      {
         var _loc2_:LoaderInfo = param1.target as LoaderInfo;
         this.calculateProgress();
         dispatchEvent(new ProgressEvent(ProgressEvent.PROGRESS));
      }
      
      private function handleFileLoaded(param1:Event) : void
      {
         var _loc2_:LoaderInfo = param1.target as LoaderInfo;
         _loc2_.removeEventListener(IOErrorEvent.IO_ERROR,this.handleFileError);
         _loc2_.removeEventListener(Event.COMPLETE,this.handleFileLoaded);
         _loc2_.removeEventListener(ProgressEvent.PROGRESS,this.handleFileProgress);
         this._loadersMeta[_loc2_.loader].ready = true;
         var _loc3_:Boolean = this.checkIfAllReady();
         if(_loc3_)
         {
            this.notifyReady();
         }
      }
      
      private function notifyReady() : void
      {
         this._notificationTimer = new Timer(500,1);
         this._notificationTimer.addEventListener(TimerEvent.TIMER_COMPLETE,this.handleNotificationTimer);
         this._notificationTimer.start();
      }
      
      private function handleNotificationTimer(param1:TimerEvent) : void
      {
         (param1.target as Timer).removeEventListener(TimerEvent.TIMER_COMPLETE,this.handleNotificationTimer);
         dispatchEvent(new Event(Event.COMPLETE));
      }
      
      private function handleFileError(param1:IOErrorEvent) : void
      {
         dispatchEvent(param1.clone());
      }
      
      private function checkIfAllReady() : Boolean
      {
         var _loc2_:Object = null;
         var _loc1_:Boolean = true;
         for each(_loc2_ in this._loadersMeta)
         {
            _loc1_ &&= Boolean(_loc2_.ready);
         }
         return _loc1_;
      }
      
      private function calculateProgress() : void
      {
         var _loc4_:Loader = null;
         var _loc1_:Number = 0;
         var _loc2_:Number = 0;
         var _loc3_:int = 0;
         while(_loc3_ < this._loaders.length)
         {
            _loc4_ = this._loaders[_loc3_];
            if(_loc4_.contentLoaderInfo.bytesTotal > 0)
            {
               _loc1_ += _loc4_.contentLoaderInfo.bytesTotal;
               _loc2_ += _loc4_.contentLoaderInfo.bytesLoaded;
            }
            else
            {
               _loc1_ += _loc1_ / (_loc3_ + 1);
            }
            _loc3_++;
         }
         this._bytesTotal = _loc1_;
         this._bytesLoaded = _loc2_;
      }
   }
}

