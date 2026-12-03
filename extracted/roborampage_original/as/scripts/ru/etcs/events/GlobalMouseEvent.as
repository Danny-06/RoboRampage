package ru.etcs.events
{
   import flash.display.InteractiveObject;
   import flash.events.MouseEvent;
   
   public class GlobalMouseEvent extends MouseEvent
   {
      
      public static const MOUSE_UP:String = "mouseUp";
      
      public static const MOUSE_DOWN:String = "mouseDown";
      
      public static const MOUSE_WHEEL:String = "mouseWheel";
      
      public static const MOUSE_MOVE:String = "mouseMove";
      
      private var __stageX:Number = 0;
      
      private var __stageY:Number = 0;
      
      public function GlobalMouseEvent(param1:String, param2:Boolean = true, param3:Boolean = false, param4:Number = 0, param5:Number = 0, param6:Number = 0, param7:Number = 0, param8:InteractiveObject = null, param9:Boolean = false, param10:Boolean = false, param11:Boolean = false, param12:Boolean = false, param13:int = 0)
      {
         super(param1,param2,param3,param4,param5,param8,param9,param10,param11,param12,param13);
         this.__stageX = param6;
         this.__stageY = param7;
      }
      
      override public function toString() : String
      {
         return "[GlobalMouseEvent type=\"" + type + "\" bubbles=" + bubbles + " cancelable=" + cancelable + " eventPhase=" + eventPhase + " localX=" + localX + " localY=" + localY + " stageX=" + this.stageX + " stageY=" + this.stageY + " relatedObject=" + relatedObject + " ctrlKey=" + ctrlKey + " altKey=" + altKey + " shiftKey=" + shiftKey + " delta=" + delta + "]";
      }
      
      override public function get stageX() : Number
      {
         return this.__stageX;
      }
      
      override public function get stageY() : Number
      {
         return this.__stageY;
      }
   }
}

