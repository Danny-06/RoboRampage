package com.miniclip.box2dgame.events
{
   public class SoundMessage extends GameMessage
   {
      
      public static const SOUND:String = "sound";
      
      public static const SOUND_STOP:String = "sound_stop";
      
      public var id:String;
      
      public var position:int;
      
      public var delay:int;
      
      public function SoundMessage(param1:String, param2:int, param3:String, param4:int = -1, param5:int = -1)
      {
         super(param1,param2);
         this.id = param3;
         this.position = param4;
         this.delay = param5;
      }
   }
}

