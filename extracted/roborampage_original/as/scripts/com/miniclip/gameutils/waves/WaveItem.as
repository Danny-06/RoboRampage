package com.miniclip.gameutils.waves
{
   public class WaveItem
   {
      
      public static const TYPE_ACTOR:String = "actor";
      
      public static const TYPE_SOUND:String = "sound";
      
      public static const TYPE_TEXT:String = "text";
      
      public static const TYPE_ASSET:String = "asset";
      
      public var time:uint;
      
      public var type:String;
      
      public var details:*;
      
      public var required:Boolean;
      
      public function WaveItem(param1:uint, param2:String, param3:*, param4:Boolean)
      {
         super();
         this.time = param1;
         this.type = param2;
         this.details = param3;
         this.required = param4;
      }
      
      public function toString() : String
      {
         return "[ WaveItem - time:" + this.time + ", type:" + this.type + ", details: " + this.details + ", required:" + this.required + " ]";
      }
   }
}

