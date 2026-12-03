package com.miniclip.box2dgame.actors
{
   import Box2D.Dynamics.b2FilterData;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actions.Action;
   
   public class CharacterActor extends BaseActor
   {
      
      public function CharacterActor(param1:World, param2:b2FilterData = null, param3:String = null)
      {
         super(param1,param2,param3);
      }
      
      public function performAction(param1:Action) : void
      {
      }
   }
}

