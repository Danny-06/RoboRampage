package com.miniclip.scrapattack.sound
{
   import flash.utils.Timer;
   
   public class PlayDelay extends Timer
   {
      
      public var name:String;
      
      public var position:int;
      
      public function PlayDelay(param1:Number, param2:String, param3:int)
      {
         super(param1,1);
         this.name = param2;
         this.position = param3;
      }
   }
}

