package com.miniclip.box2dgame.actors
{
   import Box2D.Common.Math.b2Vec2;
   import Box2D.Dynamics.Joints.b2Joint;
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2Fixture;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.boxgame;
   import com.miniclip.box2dgame.gadgets.Gadget;
   import com.miniclip.box2dgame.types.ContactNotification;
   import com.miniclip.box2dgame.types.Kinematics;
   import com.miniclip.box2dgame.utils.PointUtils;
   import flash.events.EventDispatcher;
   import flash.geom.Point;
   
   use namespace boxgame;
   
   public class BaseActor extends EventDispatcher implements Actor
   {
      
      protected var _world:World;
      
      protected var _bodies:Vector.<b2Body> = new Vector.<b2Body>();
      
      protected var _joints:Vector.<b2Joint> = new Vector.<b2Joint>();
      
      protected var _gadgets:Vector.<Gadget> = new Vector.<Gadget>();
      
      private var _symbolID:String = "";
      
      private var _velocity:Point = new Point();
      
      private var _centerOffset:Point = new Point(0,0);
      
      protected var _health:Number = 100;
      
      private var _inWorld:Boolean = false;
      
      private var _inited:Boolean = false;
      
      protected var _kinematics:Kinematics;
      
      protected var _kinematicsIsCached:Boolean;
      
      public function BaseActor(param1:World, param2:b2FilterData = null, param3:String = null)
      {
         super();
         this._symbolID = param3;
         this.centerOffset = new Point(0,0);
         if(!param2)
         {
            param2 = new b2FilterData();
         }
         this._kinematics = new Kinematics();
         if(!param1)
         {
            throw new Error("A valid World instance must be specified");
         }
         this._world = param1;
         this.initialize(param2);
      }
      
      public function step(param1:Number) : void
      {
         this.stepGadgets(param1);
         this._kinematicsIsCached = false;
      }
      
      public function takeDamage(param1:Number) : Number
      {
         if(this._health > 0)
         {
            this._health -= param1;
            this.checkHealth();
         }
         return this._health;
      }
      
      public function restoreHealth(param1:Number) : Number
      {
         this._health = param1;
         return this._health;
      }
      
      final public function sleep() : void
      {
         var _loc3_:b2Body = null;
         var _loc1_:uint = this._bodies.length;
         var _loc2_:int = 0;
         while(_loc2_ < _loc1_)
         {
            _loc3_ = this._bodies[_loc2_];
            _loc3_.SetAwake(false);
            _loc2_++;
         }
      }
      
      public function applyImpulse(param1:Point, param2:Point) : void
      {
         var _loc5_:b2Body = null;
         var _loc3_:uint = this._bodies.length;
         var _loc4_:int = 0;
         while(_loc4_ < _loc3_)
         {
            _loc5_ = this._bodies[_loc4_];
            _loc5_.ApplyImpulse(this.point2b2Vect2(param1),this.point2b2Vect2(param2));
            _loc4_++;
         }
      }
      
      public function applyForce(param1:Point, param2:Point) : void
      {
         var _loc5_:b2Body = null;
         var _loc3_:uint = this._bodies.length;
         var _loc4_:int = 0;
         while(_loc4_ < _loc3_)
         {
            _loc5_ = this._bodies[_loc4_];
            _loc5_.ApplyForce(this.point2b2Vect2(param1),this.point2b2Vect2(param2));
            _loc4_++;
         }
      }
      
      public function addBody(param1:b2Body) : b2Body
      {
         param1.SetUserData(this);
         this._bodies.push(param1);
         return param1;
      }
      
      public function addJoint(param1:b2Joint) : b2Joint
      {
         this._joints.push(param1);
         return param1;
      }
      
      protected function checkHealth() : void
      {
         if(this.health <= 0)
         {
            this._world.removeActor(this);
         }
      }
      
      protected function createBodies(param1:b2FilterData) : void
      {
      }
      
      final protected function clearBodies() : void
      {
         var _loc3_:b2Body = null;
         var _loc1_:int = int(this._bodies.length);
         var _loc2_:int = 0;
         while(_loc2_ < _loc1_)
         {
            _loc3_ = this._bodies[_loc2_];
            _loc3_.SetUserData(null);
            this._world.world.DestroyBody(_loc3_);
            _loc2_++;
         }
         this._bodies = new Vector.<b2Body>();
      }
      
      final protected function clearFixtures(param1:b2Body) : void
      {
         var _loc3_:b2Fixture = null;
         var _loc2_:b2Fixture = param1.GetFixtureList();
         while(_loc2_)
         {
            _loc3_ = _loc2_;
            _loc2_ = _loc3_.GetNext();
            param1.DestroyFixture(_loc3_);
         }
      }
      
      protected function addBodiesToWorld() : void
      {
         var _loc3_:b2Body = null;
         var _loc1_:uint = this._bodies.length;
         var _loc2_:int = 0;
         while(_loc2_ < _loc1_)
         {
            _loc3_ = this._bodies[_loc2_];
            _loc3_.SetActive(true);
            _loc2_++;
         }
      }
      
      protected function removeBodiesFromWorld() : void
      {
         var _loc3_:b2Body = null;
         var _loc1_:uint = this._bodies.length;
         var _loc2_:int = 0;
         while(_loc2_ < _loc1_)
         {
            _loc3_ = this._bodies[_loc2_];
            _loc3_.SetActive(false);
            _loc2_++;
         }
      }
      
      protected function onCollision(param1:ContactNotification) : void
      {
      }
      
      protected function onAddedToWorld() : void
      {
      }
      
      protected function onRemovedFromWorld() : void
      {
      }
      
      final public function b2Vect2Point(param1:b2Vec2) : Point
      {
         return new Point(param1.x,param1.y);
      }
      
      final public function point2b2Vect2(param1:Point) : b2Vec2
      {
         return new b2Vec2(param1.x,param1.y);
      }
      
      protected function stepGadgets(param1:Number) : void
      {
         var _loc4_:Gadget = null;
         var _loc2_:uint = this._gadgets.length;
         var _loc3_:int = 0;
         while(_loc3_ < _loc2_)
         {
            _loc4_ = this._gadgets[_loc3_];
            _loc4_.step(param1);
            _loc3_++;
         }
      }
      
      private function initialize(param1:b2FilterData) : void
      {
         if(!this._inited)
         {
            this.createBodies(param1);
            this.removeBodiesFromWorld();
            this._inited = true;
         }
      }
      
      public function setPosition(param1:Point) : void
      {
         var _loc2_:b2Body = null;
         if(!PointUtils.isValid(param1))
         {
            throw new Error("ERROR. Attempting to call BaseActor::setPosition with an invalid Point (x or y are NaN)");
         }
         if(this._bodies.length > 0)
         {
            _loc2_ = this._bodies[0];
            _loc2_.SetPosition(this.point2b2Vect2(param1));
         }
      }
      
      public function setAngle(param1:Number) : void
      {
         var _loc2_:b2Body = null;
         if(this._bodies.length > 0)
         {
            _loc2_ = this._bodies[0];
            _loc2_.SetAngle(param1);
         }
      }
      
      public function setLinearVelocity(param1:Point) : void
      {
         var _loc4_:b2Body = null;
         var _loc2_:uint = this._bodies.length;
         var _loc3_:int = 0;
         while(_loc3_ < _loc2_)
         {
            _loc4_ = this._bodies[_loc3_];
            _loc4_.SetLinearVelocity(this.point2b2Vect2(param1));
            _loc3_++;
         }
      }
      
      final boxgame function addToWorld() : void
      {
         if(this._inWorld)
         {
            return;
         }
         this.addBodiesToWorld();
         this._inWorld = true;
         this.onAddedToWorld();
      }
      
      final boxgame function removeFromWorld() : void
      {
         if(!this._inWorld)
         {
            return;
         }
         this.removeBodiesFromWorld();
         this._inWorld = false;
         this.onRemovedFromWorld();
      }
      
      final boxgame function destroy() : void
      {
         this.clearBodies();
         this._inWorld = false;
      }
      
      final boxgame function notifyCollision(param1:ContactNotification) : void
      {
         this.onCollision(param1);
      }
      
      protected function get kinematics() : Kinematics
      {
         var _loc1_:b2Vec2 = null;
         var _loc2_:b2Body = null;
         if(this._kinematicsIsCached)
         {
            return this._kinematics;
         }
         if(this._bodies.length > 0)
         {
            _loc2_ = this._bodies[0];
            _loc1_ = _loc2_.GetPosition();
            this._kinematics.position.x = _loc1_.x;
            this._kinematics.position.y = _loc1_.y;
            _loc1_ = _loc2_.GetLinearVelocity();
            this._kinematics.linearVelocity.x = _loc1_.x;
            this._kinematics.linearVelocity.y = _loc1_.y;
            this._kinematics.angle = _loc2_.GetAngle();
            this._kinematics.angularVelocity = _loc2_.GetAngularVelocity();
         }
         this._kinematicsIsCached = true;
         return this._kinematics;
      }
      
      public function get position() : Point
      {
         return this.kinematics.position;
      }
      
      public function get linearVelocity() : Point
      {
         return this.kinematics.linearVelocity;
      }
      
      public function get angularVelocity() : Number
      {
         return this.kinematics.angularVelocity;
      }
      
      public function get angle() : Number
      {
         return this.kinematics.angle;
      }
      
      public function get active() : Boolean
      {
         var _loc1_:b2Body = null;
         if(this._bodies.length > 0)
         {
            _loc1_ = this._bodies[0];
            return _loc1_.IsActive();
         }
         return false;
      }
      
      public function set active(param1:Boolean) : void
      {
         var _loc4_:b2Body = null;
         var _loc2_:uint = this._bodies.length;
         var _loc3_:int = 0;
         while(_loc3_ < _loc2_)
         {
            _loc4_ = this._bodies[_loc3_];
            _loc4_.SetActive(param1);
            _loc3_++;
         }
      }
      
      public function get world() : World
      {
         return this._world;
      }
      
      public function get health() : Number
      {
         return this._health;
      }
      
      public function get symbolID() : String
      {
         return this._symbolID;
      }
      
      public function set symbolID(param1:String) : void
      {
         this._symbolID = param1;
      }
      
      public function get centerOffset() : Point
      {
         return this._centerOffset;
      }
      
      public function set centerOffset(param1:Point) : void
      {
         this._centerOffset = param1;
      }
   }
}

