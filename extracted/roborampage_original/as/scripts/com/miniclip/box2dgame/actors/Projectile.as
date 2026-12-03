package com.miniclip.box2dgame.actors
{
   import Box2D.Collision.Shapes.b2CircleShape;
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2BodyDef;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2FixtureDef;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.types.ContactNotification;
   import com.miniclip.box2dgame.types.Material;
   import com.miniclip.box2dgame.utils.BodyUtils;
   import flash.geom.Point;
   
   public class Projectile extends BaseActor
   {
      
      protected var _position:Point;
      
      protected var _initialVelocity:Point;
      
      private var _compensateGravity:Boolean;
      
      private var _ricochet:Boolean;
      
      private var _damagePoints:Number;
      
      private var _damageInflicted:Number = 0;
      
      protected var _material:Material;
      
      protected var _filterData:b2FilterData;
      
      protected var _lifeSpan:Number = -1;
      
      protected var _elapsed:Number = 0;
      
      protected var _radius:Number;
      
      protected var _damageAlreadyApplied:Boolean = false;
      
      private var _collisionInfo:ContactNotification = null;
      
      public function Projectile(param1:World, param2:Point = null, param3:Point = null, param4:Boolean = true, param5:Boolean = false, param6:Material = null, param7:b2FilterData = null, param8:Number = 0.1)
      {
         this._radius = param8;
         if(!param6)
         {
            param6 = new Material(0,0,10);
         }
         this._material = param6;
         if(!param2)
         {
            param2 = new Point();
         }
         this._position = param2;
         if(!param3)
         {
            param3 = new Point();
         }
         this._initialVelocity = param3;
         this._compensateGravity = param4;
         this._ricochet = param5;
         super(param1,param7);
      }
      
      override public function step(param1:Number) : void
      {
         var _loc2_:BodyUtils = null;
         super.step(param1);
         if(Boolean(_bodies[0]) && this._compensateGravity)
         {
            _loc2_ = new BodyUtils();
            _loc2_.compensateGravity(_bodies[0],param1);
         }
         if(this._lifeSpan > 0 && this._elapsed > this._lifeSpan)
         {
            this.onTerminate();
         }
         this._elapsed += param1;
      }
      
      protected function onTerminate() : void
      {
         _world.destroyActor(this);
      }
      
      protected function onExplode() : void
      {
      }
      
      override protected function createBodies(param1:b2FilterData) : void
      {
         this._filterData = param1;
         var _loc2_:b2BodyDef = new b2BodyDef();
         _loc2_.position.Set(this._position.x,this._position.y);
         if(this._material.density > 0)
         {
            _loc2_.type = b2Body.b2_dynamicBody;
         }
         var _loc3_:b2FixtureDef = new b2FixtureDef();
         _loc3_.density = this._material.density;
         _loc3_.friction = this._material.friction;
         _loc3_.restitution = this._material.restitution;
         _loc3_.shape = new b2CircleShape(this._radius);
         _loc3_.filter = param1;
         var _loc4_:b2Body = _world.world.CreateBody(_loc2_);
         _loc4_.CreateFixture(_loc3_);
         addBody(_loc4_);
      }
      
      override protected function onCollision(param1:ContactNotification) : void
      {
         if(!this._ricochet)
         {
            _world.destroyActor(this);
            this._collisionInfo = param1;
         }
      }
      
      public function clone() : Projectile
      {
         var _loc1_:Projectile = new Projectile(_world,position,linearVelocity,this.compensateGravity,this.ricochet,this._material,this._filterData);
         _loc1_.damagePoints = this.damagePoints;
         _loc1_.symbolID = this.symbolID;
         return _loc1_;
      }
      
      override public function setLinearVelocity(param1:Point) : void
      {
         super.setLinearVelocity(param1);
         this._initialVelocity = param1;
      }
      
      public function giveDamage(param1:BaseActor) : void
      {
         if(this._damageAlreadyApplied == false)
         {
            param1.takeDamage(this._damagePoints);
            this._damageInflicted += this._damagePoints;
            this._damageAlreadyApplied = true;
         }
      }
      
      public function get compensateGravity() : Boolean
      {
         return this._compensateGravity;
      }
      
      public function set compensateGravity(param1:Boolean) : void
      {
         this._compensateGravity = param1;
      }
      
      public function get ricochet() : Boolean
      {
         return this._ricochet;
      }
      
      public function set ricochet(param1:Boolean) : void
      {
         this._ricochet = param1;
      }
      
      public function get damagePoints() : Number
      {
         return this._damagePoints;
      }
      
      public function set damagePoints(param1:Number) : void
      {
         this._damagePoints = param1;
      }
      
      public function get damageInflicted() : Number
      {
         return this._damageInflicted;
      }
      
      public function get lifeSpan() : Number
      {
         return this._lifeSpan;
      }
      
      public function set lifeSpan(param1:Number) : void
      {
         this._lifeSpan = param1;
      }
      
      public function get collisionInfo() : ContactNotification
      {
         return this._collisionInfo;
      }
   }
}

