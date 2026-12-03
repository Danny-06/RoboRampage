package com.miniclip.terraingame.actors
{
   import com.miniclip.box2dgame.actors.Actor;
   
   public interface TerrainAwareActor extends Actor
   {
      
      function preventTerrainTunneling(param1:Number) : void;
   }
}

