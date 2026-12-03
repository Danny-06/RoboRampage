package ru.etcs.ui
{
   import flash.display.Loader;
   import flash.events.AsyncErrorEvent;
   import flash.events.Event;
   import flash.events.EventDispatcher;
   import flash.events.StatusEvent;
   import flash.net.LocalConnection;
   import flash.utils.ByteArray;
   import ru.etcs.events.GlobalMouseEvent;
   
   public class GlobalMouse
   {
      
      private static var dispatcher:EventDispatcher;
      
      private static var loader:Loader;
      
      private static var connection:LocalConnection;
      
      private static var bytes:ByteArray;
      
      private static var connectionName:String;
      
      private static var initialized:Boolean = false;
      
      public function GlobalMouse()
      {
         super();
      }
      
      private static function init() : void
      {
         if(GlobalMouse.initialized)
         {
            return;
         }
         var _loc1_:String = "43575309DC020000789C9590C14EC24014456FA7C50E22220A764363E20EE3CEA50B480071019A901097A669274252A68456E5135CB1ECC68DDFE007F92B38AF039198886116CDBC7BDF3D6FFAE6C83D02A50FE0CC40BB0C755A6CB95C36CC4F06BC7DE114A18F5EE47B612B9252F8C9389290DE4460123DC7A2D7422C923BAA23D9918998DDCCA8F0C32826A94F4DEDE85502973A41C5AD278350CC545406EBA6E154FBC3E9DA5D19FDE865358C6EBFCC879110A176B3EBDACE4C7841D01BC789904AA13777E6FEC8934FEA79FA5F9016C1B187D5E146D34D2D70C64D3765CAA9D1D75A140103EC02469CCC70051273EF394AB8480B1B791DD81B3859CBB5A36996E1DEFFE0EC05A75E5627920DCEED8A2ACFC9CA77B55025A14BD97DCE6A691EB6A914CBE08581B3413AD88554DC463ADC8554DA463A5A946859661D2C1061E2A1F10F502B0C16CBE0E53FE1366C83767C9CCD39513BCE8357B4A66757070E9AAAFC068E7B8A4A";
         var _loc2_:uint = uint(_loc1_.length);
         GlobalMouse.bytes = new ByteArray();
         GlobalMouse.dispatcher = new EventDispatcher();
         var _loc3_:uint = 0;
         while(_loc3_ < _loc2_)
         {
            GlobalMouse.bytes.writeByte(Number("0x" + _loc1_.substr(_loc3_,2)));
            _loc3_ += 2;
         }
         GlobalMouse.loader = new Loader();
         GlobalMouse.loader.contentLoaderInfo.addEventListener(Event.COMPLETE,GlobalMouse.completeHandler);
         GlobalMouse.loader.loadBytes(GlobalMouse.bytes);
         GlobalMouse.connectionName = "mouseLC_" + new Date().getTime();
         GlobalMouse.initialized = true;
      }
      
      private static function completeHandler(param1:Event) : void
      {
         GlobalMouse.connection = new LocalConnection();
      }
      
      private static function statusHandler(param1:StatusEvent) : void
      {
      }
      
      private static function anyncErrorHandler(param1:AsyncErrorEvent) : void
      {
      }
      
      public static function mouseUpHandler(param1:String = null) : void
      {
         var _loc2_:Array = param1.split(",");
         var _loc3_:Number = Number(_loc2_[0]);
         var _loc4_:Number = Number(_loc2_[1]);
         var _loc5_:GlobalMouseEvent = new GlobalMouseEvent(GlobalMouseEvent.MOUSE_UP,true,false,_loc3_,_loc4_,_loc3_,_loc4_,null,false,false,false,false,0);
         GlobalMouse.dispatcher.dispatchEvent(_loc5_);
      }
      
      public static function mouseDownHandler(param1:String = null) : void
      {
         var _loc2_:Array = param1.split(",");
         var _loc3_:Number = Number(_loc2_[0]);
         var _loc4_:Number = Number(_loc2_[1]);
         var _loc5_:GlobalMouseEvent = new GlobalMouseEvent(GlobalMouseEvent.MOUSE_DOWN,true,false,_loc3_,_loc4_,_loc3_,_loc4_,null,false,false,false,false,0);
         GlobalMouse.dispatcher.dispatchEvent(_loc5_);
      }
      
      public static function mouseWheelHandler(param1:String = null) : void
      {
         var _loc2_:Array = param1.split(",");
         var _loc3_:Number = Number(_loc2_[0]);
         var _loc4_:Number = Number(_loc2_[1]);
         var _loc5_:Number = Number(_loc2_[2]);
         var _loc6_:GlobalMouseEvent = new GlobalMouseEvent(GlobalMouseEvent.MOUSE_WHEEL,true,false,_loc3_,_loc4_,_loc3_,_loc4_,null,false,false,false,false,_loc5_);
         GlobalMouse.dispatcher.dispatchEvent(_loc6_);
      }
      
      public static function mouseMoveHandler(param1:String = null) : void
      {
         var _loc2_:Array = param1.split(",");
         var _loc3_:Number = Number(_loc2_[0]);
         var _loc4_:Number = Number(_loc2_[1]);
         var _loc5_:GlobalMouseEvent = new GlobalMouseEvent(GlobalMouseEvent.MOUSE_MOVE,true,false,_loc3_,_loc4_,_loc3_,_loc4_,null,false,false,false,false,0);
         GlobalMouse.dispatcher.dispatchEvent(_loc5_);
      }
      
      public static function addEventListener(param1:String, param2:Function, param3:Boolean = false, param4:int = 0, param5:Boolean = false) : void
      {
         GlobalMouse.init();
         GlobalMouse.dispatcher.addEventListener(param1,param2,param3,param4);
      }
      
      public static function dispatchEvent(param1:Event) : Boolean
      {
         GlobalMouse.init();
         return GlobalMouse.dispatcher.dispatchEvent(param1);
      }
      
      public static function hasEventListener(param1:String) : Boolean
      {
         GlobalMouse.init();
         return GlobalMouse.dispatcher.hasEventListener(param1);
      }
      
      public static function removeEventListener(param1:String, param2:Function, param3:Boolean = false) : void
      {
         GlobalMouse.init();
         GlobalMouse.dispatcher.removeEventListener(param1,param2,param3);
      }
      
      public static function willTrigger(param1:String) : Boolean
      {
         GlobalMouse.init();
         return GlobalMouse.dispatcher.willTrigger(param1);
      }
   }
}

