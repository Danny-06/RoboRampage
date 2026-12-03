package com.miniclip.box2dgame.events
{
   import flash.events.Event;
   
   public class GameEvent extends Event
   {
      
      public static const AWARD_REQUEST:String = "award_request";
      
      public static const AWARD_GIVEN:String = "award_given";
      
      public static const AWARD_NOT_GIVEN:String = "award_not_given";
      
      private var _data:*;
      
      public function GameEvent(param1:String, param2:* = null, param3:Boolean = false, param4:Boolean = false)
      {
         super(param1,param3,param4);
         this._data = param2;
      }
      
      public function get data() : *
      {
         return this._data;
      }
   }
}

