package com.miniclip.scrapattack.gadgets
{
   import Box2D.Common.Math.b2Vec2;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2Fixture;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.types.ContactNotification;
   import com.miniclip.box2dgame.types.Material;
   import com.miniclip.scrapattack.actors.Explosion;
   import flash.geom.Point;
   
   public class FlamethrowerBullet extends Projectile
   {
      
      private var _explosion:Explosion;
      
      private var _lastCollisionRadiusUpdate:Number;
      
      public function FlamethrowerBullet(param1:World, param2:Point = null, param3:Point = null, param4:Boolean = true, param5:Boolean = false, param6:Material = null, param7:b2FilterData = null, param8:Explosion = null, param9:uint = 1)
      {
         super(param1,param2,param3,param4,param5,param6,param7,0.3 + param9 / 20);
         damagePoints = 0;
         this._lastCollisionRadiusUpdate = 0;
      }
      
      override protected function createBodies(param1:b2FilterData) : void
      {
         super.createBodies(param1);
         var _loc2_:b2Fixture = _bodies[0].GetFixtureList();
         _loc2_.SetSensor(true);
      }
      
      override public function step(param1:Number) : void
      {
         var _loc2_:Number = NaN;
         var _loc3_:Number = NaN;
         var _loc4_:b2Vec2 = null;
         super.step(param1);
         if(_bodies[0])
         {
            _loc2_ = 20;
            _loc3_ = 3.8;
            _loc4_ = _bodies[0].GetLinearVelocity();
            if(_loc4_.Length() > _loc3_)
            {
               _loc4_.Multiply(0.93);
               _bodies[0].SetLinearVelocity(_loc4_);
            }
         }
      }
      
      override public function clone() : Projectile
      {
         var _loc1_:Projectile = new FlamethrowerBullet(_world,position,linearVelocity,compensateGravity,ricochet,_material,_filterData);
         _loc1_.damagePoints = this.damagePoints;
         _loc1_.symbolID = this.symbolID;
         return _loc1_;
      }
      
      override protected function onCollision(param1:ContactNotification) : void
      {
      }
   }
}

