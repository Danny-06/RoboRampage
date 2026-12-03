package com.miniclip.scrapattack.actors.bosses
{
   import com.miniclip.box2dgame.actors.CharacterActor;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.scrapattack.gadgets.Gun;
   import flash.display.MovieClip;
   
   public class BossBazooka extends Gun
   {
      
      public function BossBazooka(param1:CharacterActor, param2:MovieClip = null)
      {
         super(param1,param2);
      }
      
      override protected function fire() : void
      {
         var _loc1_:Projectile = getNewProjectile();
         _loc1_.setPosition(bulletInfo.position);
         _loc1_.setLinearVelocity(bulletInfo.velocity);
         _owner.world.addActor(_loc1_);
         _owner.world.requestSoundEffect(_sound);
      }
   }
}

