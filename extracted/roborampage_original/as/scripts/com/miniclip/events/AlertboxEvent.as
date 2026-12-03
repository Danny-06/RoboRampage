package com.miniclip.events
{
   import flash.events.Event;
   
   public class AlertboxEvent extends Event
   {
      
      public static const CLOSE:String = "alertbox_close";
      
      public function AlertboxEvent(param1:String, param2:Boolean = false, param3:Boolean = false)
      {
         super(param1,param2,param3);
      }
      
      override public function clone() : Event
      {
         return new AlertboxEvent(type,bubbles,cancelable);
      }
   }
}

