package com.miniclip.scrapattack.gadgets
{
   import Box2D.Dynamics.b2FilterData;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.types.ContactNotification;
   import com.miniclip.box2dgame.types.Material;
   import com.miniclip.scrapattack.actors.CageActor;
   import com.miniclip.scrapattack.actors.Explosion;
   import flash.geom.Point;
   
   public class Rocket extends Projectile
   {
      
      private var _explosion:Explosion;
      
      protected var _exploded:Boolean = false;
      
      public function Rocket(param1:World, param2:Point = null, param3:Point = null, param4:Boolean = true, param5:Boolean = false, param6:Material = null, param7:b2FilterData = null, param8:Explosion = null)
      {
         super(param1,param2,param3,param4,param5,param6,param7,0.3);
         damagePoints = 0;
         if(!param8)
         {
            param8 = new Explosion(_world,param2,1.5,25,null);
         }
         this._explosion = param8;
      }
      
      override protected function onCollision(param1:ContactNotification) : void
      {
         if(!(param1.actorB is Explosion) && !(param1.actorB is CageActor))
         {
            this.onExplode();
         }
         super.onCollision(param1);
      }
      
      override protected function onExplode() : void
      {
         if(this._exploded)
         {
            return;
         }
         this._explosion.setPosition(this.position.clone());
         this._explosion.velocity = this.linearVelocity.clone();
         super.onExplode();
         _world.addActor(this._explosion);
      }
      
      override public function clone() : Projectile
      {
         var _loc1_:Rocket = null;
         _loc1_ = new Rocket(_world,position,linearVelocity,compensateGravity,ricochet,_material,_filterData);
         _loc1_.damagePoints = this.damagePoints;
         _loc1_.symbolID = this.symbolID;
         return _loc1_;
      }
   }
}

