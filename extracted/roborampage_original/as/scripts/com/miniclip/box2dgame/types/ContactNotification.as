package com.miniclip.box2dgame.types
{
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2Fixture;
   import com.miniclip.box2dgame.actors.BaseActor;
   import flash.geom.Point;
   
   public class ContactNotification
   {
      
      private var _actorA:BaseActor;
      
      private var _bodyA:b2Body;
      
      private var _fixtureA:b2Fixture;
      
      private var _actorB:BaseActor;
      
      private var _bodyB:b2Body;
      
      private var _fixtureB:b2Fixture;
      
      private var _location:Point;
      
      public function ContactNotification(param1:b2Fixture, param2:b2Fixture, param3:Point)
      {
         super();
         this._fixtureA = param1;
         this._fixtureB = param2;
         this._bodyA = param1.GetBody();
         this._bodyB = param2.GetBody();
         this._actorA = BaseActor(this._bodyA.GetUserData());
         this._actorB = BaseActor(this._bodyB.GetUserData());
         this._location = param3;
      }
      
      public function toString() : String
      {
         var _loc1_:String = "[ContactNotification object]:\n";
         _loc1_ += " location:" + this.location + "\n";
         _loc1_ += " actorA  :" + this._actorA + "\n";
         _loc1_ += " actorB  :" + this._actorB + "\n";
         _loc1_ += " fixtureA:" + this._fixtureA.GetAABB() + "\n";
         return _loc1_ + (" fixtureB:" + this._fixtureB.GetAABB() + "\n");
      }
      
      public function get location() : Point
      {
         return this._location;
      }
      
      public function get actorA() : BaseActor
      {
         return this._actorA;
      }
      
      public function get actorB() : BaseActor
      {
         return this._actorB;
      }
      
      public function get bodyA() : b2Body
      {
         return this._bodyA;
      }
      
      public function get bodyB() : b2Body
      {
         return this._bodyB;
      }
      
      public function get fixtureA() : b2Fixture
      {
         return this._fixtureA;
      }
      
      public function get fixtureB() : b2Fixture
      {
         return this._fixtureB;
      }
   }
}

