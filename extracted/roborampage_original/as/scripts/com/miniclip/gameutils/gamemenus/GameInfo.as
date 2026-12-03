package com.miniclip.gameutils.gamemenus
{
   public class GameInfo
   {
      
      public var id:String;
      
      public var shortName:String;
      
      public var longName:String;
      
      public var version:String;
      
      public function GameInfo(param1:String = "", param2:String = "", param3:String = "", param4:String = "")
      {
         super();
         this.id = param1;
         this.shortName = param2;
         this.longName = param3;
         this.version = param4;
      }
   }
}

