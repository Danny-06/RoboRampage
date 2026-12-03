package com.miniclip.scrapattack.utils
{
   import com.miniclip.MiniclipGameManager;
   import com.miniclip.events.AvatarEvent;
   import com.miniclip.gamemanager.GameAvatars;
   import com.miniclip.gamemanager.YoMe;
   import com.miniclip.gamemanager.avatars.AvatarParts;
   import com.miniclip.gamemanager.avatars.AvatarRegistration;
   import flash.display.Bitmap;
   import flash.display.BitmapData;
   import flash.display.Stage;
   import flash.events.Event;
   import flash.events.EventDispatcher;
   import flash.geom.Matrix;
   
   public class YoMeLoader extends EventDispatcher
   {
      
      private var _stage:Stage;
      
      private var _bitmap:Bitmap;
      
      private var _smallBitmap:Bitmap;
      
      public function YoMeLoader(param1:Stage)
      {
         super();
         this._stage = param1;
      }
      
      public function load(param1:int) : void
      {
         this._bitmap = null;
         var _loc2_:GameAvatars = MiniclipGameManager.avatars;
         var _loc3_:YoMe = _loc2_.load(param1,false,false);
         _loc3_.addEventListener(AvatarEvent.READY,this.handleAvatarReady);
         _loc3_.addEventListener(AvatarEvent.ERROR,this.handleAvatarError);
         _loc3_.visible = false;
         this._stage.addChild(_loc3_);
      }
      
      private function handleAvatarReady(param1:AvatarEvent) : void
      {
         var _loc2_:YoMe = param1.target as YoMe;
         this._stage.removeChild(_loc2_);
         this.removeEventListeners(_loc2_);
         _loc2_.hide(AvatarParts.everything);
         _loc2_.show(AvatarParts.head);
         _loc2_.show(AvatarParts.body);
         _loc2_.show(AvatarParts.skin);
         _loc2_.setRegistration(AvatarRegistration.head);
         var _loc3_:BitmapData = new BitmapData(200,200,true,0);
         var _loc4_:Matrix = new Matrix();
         _loc4_.scale(2,2);
         _loc4_.translate(100,0);
         _loc3_.draw(_loc2_,_loc4_);
         this._bitmap = new Bitmap(_loc3_);
         _loc3_ = new BitmapData(30,30,true,0);
         _loc4_ = new Matrix();
         _loc4_.scale(0.3,0.3);
         _loc4_.translate(15,0);
         _loc3_.draw(_loc2_,_loc4_);
         this._smallBitmap = new Bitmap(_loc3_);
         dispatchEvent(new Event(Event.COMPLETE));
      }
      
      private function handleAvatarError(param1:AvatarEvent) : void
      {
         var _loc2_:YoMe = param1.target as YoMe;
         this._stage.removeChild(_loc2_);
         this.removeEventListeners(_loc2_);
         dispatchEvent(new Event(Event.COMPLETE));
      }
      
      private function removeEventListeners(param1:YoMe) : void
      {
         param1.addEventListener(AvatarEvent.READY,this.handleAvatarReady);
         param1.addEventListener(AvatarEvent.ERROR,this.handleAvatarError);
      }
      
      public function get bitmap() : Bitmap
      {
         return this._bitmap;
      }
      
      public function get smallYoMe() : Bitmap
      {
         return this._smallBitmap;
      }
   }
}

