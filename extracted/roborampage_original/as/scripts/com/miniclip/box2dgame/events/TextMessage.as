package com.miniclip.box2dgame.events
{
   public class TextMessage extends GameMessage
   {
      
      public static const TEXT:String = "text";
      
      public var title:String;
      
      public var subtitle:String;
      
      public function TextMessage(param1:int, param2:String, param3:String = "")
      {
         super(TEXT,param1);
         this.title = param2;
         this.subtitle = param3;
      }
   }
}

