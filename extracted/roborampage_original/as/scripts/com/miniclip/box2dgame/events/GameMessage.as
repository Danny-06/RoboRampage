package com.miniclip.box2dgame.events
{
   import flash.events.Event;
   
   public class GameMessage extends Event
   {
      
      public var duration:int;
      
      public function GameMessage(param1:String, param2:int, param3:Boolean = false, param4:Boolean = false)
      {
         super(param1,param3,param4);
         this.duration = param2;
      }
   }
}

