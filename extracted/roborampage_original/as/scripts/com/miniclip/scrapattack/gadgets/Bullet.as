package com.miniclip.scrapattack.gadgets
{
   import Box2D.Dynamics.b2FilterData;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.types.Material;
   import flash.geom.Point;
   
   public class Bullet extends Projectile
   {
      
      public function Bullet(param1:World, param2:Point = null, param3:Point = null, param4:Boolean = true, param5:Boolean = false, param6:Material = null, param7:b2FilterData = null, param8:Number = 0.1)
      {
         super(param1,param2,param3,param4,param5,param6,param7,param8);
         damagePoints = 0;
      }
      
      override public function clone() : Projectile
      {
         var _loc1_:Projectile = null;
         _loc1_ = new Bullet(_world,position,linearVelocity,compensateGravity,ricochet,_material,_filterData);
         _loc1_.damagePoints = this.damagePoints;
         _loc1_.symbolID = this.symbolID;
         return _loc1_;
      }
   }
}

