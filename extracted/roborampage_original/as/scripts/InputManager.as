package
{
   import events.MouseScrollDispatcher;
   import flash.display.DisplayObject;
   import flash.events.Event;
   import flash.events.KeyboardEvent;
   import flash.events.MouseEvent;
   import flash.geom.Point;
   
   public class InputManager
   {
      
      private static var _keyStatus:Object;
      
      private static var _dspObj:DisplayObject;
      
      public static var renderScale:Number;
      
      private static var _scrollDispatcher:MouseScrollDispatcher;
      
      private static var _inited:Boolean = false;
      
      public static const MOUSE_LEFT:Number = 999;
      
      public function InputManager()
      {
         super();
      }
      
      public static function init(param1:DisplayObject, param2:Number = 1) : void
      {
         _keyStatus = new Object();
         renderScale = param2;
         _dspObj = param1;
         _dspObj.stage.addEventListener(KeyboardEvent.KEY_DOWN,handleKeyDown);
         _dspObj.stage.addEventListener(KeyboardEvent.KEY_UP,handleKeyUp);
         _dspObj.stage.addEventListener(MouseEvent.MOUSE_DOWN,handleMouseDown);
         _dspObj.stage.addEventListener(MouseEvent.MOUSE_UP,handleMouseUp);
         _dspObj.stage.addEventListener(Event.DEACTIVATE,handleDeactivate);
         _scrollDispatcher = new MouseScrollDispatcher(param1.stage,100,1000,false,200);
         _scrollDispatcher.addEventListener(MouseScrollDispatcher.SCROLL_UP,handleMouseWheelUp);
         _scrollDispatcher.addEventListener(MouseScrollDispatcher.SCROLL_DOWN,handleMouseWheelDown);
         _inited = true;
      }
      
      public static function disable() : void
      {
         _dspObj = null;
      }
      
      public static function isDown(param1:Number) : Boolean
      {
         return getBoolean("k" + param1);
      }
      
      public static function isMouseDown() : Boolean
      {
         return getBoolean("k" + MOUSE_LEFT);
      }
      
      public static function getMousePosition() : Point
      {
         if(!_dspObj)
         {
            return new Point();
         }
         return new Point(_dspObj.mouseX,_dspObj.mouseY);
      }
      
      public static function getMouseWheelDelta() : Number
      {
         var _loc1_:Number = getNumber("wheel");
         _keyStatus["wheel"] = 0;
         return _loc1_;
      }
      
      private static function getBoolean(param1:String) : Boolean
      {
         var _loc2_:Boolean = false;
         if(_keyStatus.hasOwnProperty(param1))
         {
            _loc2_ = Boolean(_keyStatus[param1]);
         }
         return Boolean(_loc2_);
      }
      
      private static function getNumber(param1:String) : Number
      {
         var _loc2_:Number = 0;
         if(_keyStatus.hasOwnProperty(param1))
         {
            _loc2_ = Number(_keyStatus[param1]);
         }
         return Number(_loc2_);
      }
      
      private static function handleKeyDown(param1:KeyboardEvent) : void
      {
         _keyStatus["k" + param1.keyCode] = true;
      }
      
      private static function handleKeyUp(param1:KeyboardEvent) : void
      {
         _keyStatus["k" + param1.keyCode] = false;
      }
      
      private static function handleMouseUp(param1:MouseEvent) : void
      {
         _keyStatus["k" + MOUSE_LEFT] = false;
      }
      
      private static function handleMouseDown(param1:MouseEvent) : void
      {
         _keyStatus["k" + MOUSE_LEFT] = true;
      }
      
      private static function handleMouseWheelUp(param1:Event) : void
      {
         _keyStatus["wheel"] = 3;
      }
      
      private static function handleMouseWheelDown(param1:Event) : void
      {
         _keyStatus["wheel"] = -3;
      }
      
      private static function handleDeactivate(param1:Event) : void
      {
         _keyStatus = new Object();
      }
   }
}

