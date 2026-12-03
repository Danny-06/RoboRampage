package com.miniclip.scrapattack.actors
{
   import com.miniclip.box2dgame.actors.Actor;
   
   public interface EnemyRobot extends Robot
   {
      
      function get target() : Actor;
      
      function set target(param1:Actor) : void;
   }
}

