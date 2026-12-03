package com.miniclip.scrapattack.actors.bosses
{
   import com.miniclip.box2dgame.actors.CharacterActor;
   import com.miniclip.scrapattack.gadgets.Gun;
   import flash.display.MovieClip;
   
   public class BossFlamethrower extends Gun
   {
      
      public function BossFlamethrower(param1:CharacterActor, param2:MovieClip = null)
      {
         super(param1,param2);
         _sound = "";
      }
   }
}

