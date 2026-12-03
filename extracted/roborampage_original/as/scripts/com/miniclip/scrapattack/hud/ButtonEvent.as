package com.miniclip.scrapattack.hud
{
   import flash.events.Event;
   
   public class ButtonEvent extends Event
   {
      
      public static const PAUSE:String = "pause";
      
      public static const AUDIO:String = "audio";
      
      public var state:Boolean;
      
      public function ButtonEvent(param1:String, param2:Boolean, param3:Boolean = false, param4:Boolean = false)
      {
         super(param1,param3,param4);
         this.state = param2;
      }
   }
}

