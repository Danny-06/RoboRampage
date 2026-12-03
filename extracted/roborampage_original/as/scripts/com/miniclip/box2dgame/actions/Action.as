package com.miniclip.box2dgame.actions
{
   public class Action
   {
      
      public static const NULL:String = "null";
      
      public static const STAND:String = "stand";
      
      public static const TURN:String = "turn";
      
      public static const WALK:String = "walk";
      
      public static const RUN:String = "run";
      
      public static const AIRWALK:String = "airwalk";
      
      public static const JUMP:String = "jump";
      
      public static const FLY:String = "fly";
      
      public static const DROP:String = "drop";
      
      public static const DIE:String = "die";
      
      public static const ROLL:String = "roll";
      
      public static const REST:String = "rest";
      
      public static const SHOOT:String = "shoot";
      
      public static const STOP_SHOOTING:String = "stopshooting";
      
      private var _id:String;
      
      public var orientation:int = 0;
      
      public function Action(param1:String, param2:int = 0)
      {
         super();
         this._id = param1;
         this.orientation = param2;
      }
      
      public function get id() : String
      {
         return this._id;
      }
      
      public function toString() : String
      {
         return "{Action|id:" + this.id + "}";
      }
   }
}

