package com.miniclip.scrapattack.gadgets
{
   import Box2D.Dynamics.b2FilterData;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.types.ContactNotification;
   import com.miniclip.box2dgame.types.Material;
   import com.miniclip.scrapattack.actors.Explosion;
   import flash.geom.Point;
   
   public class Granade extends Projectile
   {
      
      private var _explosion:Explosion;
      
      public function Granade(param1:World, param2:Point = null, param3:Point = null, param4:Material = null, param5:b2FilterData = null, param6:Explosion = null)
      {
         super(param1,param2,param3,false,true,param4,param5,0.3);
         lifeSpan = 3;
         damagePoints = 0;
         if(!param6)
         {
            param6 = new Explosion(_world,param2,3,600,null);
         }
         this._explosion = param6;
      }
      
      override protected function onCollision(param1:ContactNotification) : void
      {
         if(!(param1.actorB is Explosion))
         {
            this.onTerminate();
         }
      }
      
      override protected function onTerminate() : void
      {
         this.onExplode();
         super.onTerminate();
      }
      
      override protected function onExplode() : void
      {
         this._explosion.setPosition(this.position.clone());
         _world.addActor(this._explosion);
      }
   }
}

