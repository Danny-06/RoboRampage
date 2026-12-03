package com.miniclip.box2dgame.events
{
   public class AssetMessage extends GameMessage
   {
      
      public static const ASSET:String = "asset";
      
      public var className:String;
      
      public function AssetMessage(param1:int, param2:String)
      {
         super(ASSET,param1);
         this.className = param2;
      }
   }
}

