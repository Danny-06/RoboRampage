package com.miniclip.scrapattack.controllers
{
   import com.miniclip.box2dgame.actors.CharacterActor;
   
   public class CharacterController
   {
      
      protected var _character:CharacterActor;
      
      public function CharacterController()
      {
         super();
      }
      
      public function setCharacter(param1:CharacterActor) : void
      {
         this._character = param1;
      }
      
      public function step(param1:Number) : void
      {
      }
   }
}

