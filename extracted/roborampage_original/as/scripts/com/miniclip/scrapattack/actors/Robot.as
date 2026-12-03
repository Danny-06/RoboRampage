package com.miniclip.scrapattack.actors
{
   import com.miniclip.box2dgame.actions.Action;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.terraingame.actors.TerrainActor;
   
   public interface Robot extends Actor
   {
      
      function getPose() : String;
      
      function get orientation() : int;
      
      function set orientation(param1:int) : void;
      
      function get terrain() : TerrainActor;
      
      function isHit() : Boolean;
      
      function performAction(param1:Action) : void;
   }
}

