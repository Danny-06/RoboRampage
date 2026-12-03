package com.miniclip.scrapattack.actors
{
   import com.miniclip.box2dgame.World;
   
   public class ActorBuilder
   {
      
      protected var _world:World;
      
      private var _scale:Number = 1;
      
      public function ActorBuilder(param1:World, param2:Number = 1)
      {
         super();
         this._world = param1;
         this._scale = param2;
      }
      
      public function destroy() : void
      {
         this._world = null;
      }
      
      public function get scale() : Number
      {
         return this._scale;
      }
      
      public function get world() : World
      {
         return this._world;
      }
   }
}

