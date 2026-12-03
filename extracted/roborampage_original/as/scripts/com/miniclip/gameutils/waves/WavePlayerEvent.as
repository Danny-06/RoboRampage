package com.miniclip.gameutils.waves
{
   import com.miniclip.box2dgame.events.GameEvent;
   
   public class WavePlayerEvent extends GameEvent
   {
      
      public static const WAVE_FINISHED:String = "wave_finished";
      
      public static const SPAWN:String = "spawn";
      
      public function WavePlayerEvent(param1:String, param2:* = null, param3:Boolean = false, param4:Boolean = false)
      {
         super(param1,param2,param3,param4);
      }
   }
}

