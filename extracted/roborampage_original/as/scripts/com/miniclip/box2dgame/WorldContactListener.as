package com.miniclip.box2dgame
{
   import Box2D.Collision.b2WorldManifold;
   import Box2D.Dynamics.Contacts.b2Contact;
   import Box2D.Dynamics.b2ContactListener;
   import com.miniclip.box2dgame.types.ContactNotification;
   import flash.geom.Point;
   
   public class WorldContactListener extends b2ContactListener
   {
      
      private var _queue:Vector.<ContactNotification>;
      
      public function WorldContactListener()
      {
         super();
         this._queue = new Vector.<ContactNotification>();
      }
      
      public function step() : void
      {
         this.processQueue();
      }
      
      override public function BeginContact(param1:b2Contact) : void
      {
         var _loc2_:ContactNotification = this.getContactNotification(param1);
         var _loc3_:ContactNotification = _loc2_;
         var _loc4_:ContactNotification = new ContactNotification(_loc3_.fixtureB,_loc3_.fixtureA,_loc3_.location);
         if(Boolean(_loc3_.actorA) && Boolean(_loc3_.actorB))
         {
            this._queue.push(_loc3_);
            this._queue.push(_loc4_);
         }
      }
      
      private function processQueue() : void
      {
         var _loc3_:ContactNotification = null;
         var _loc1_:uint = this._queue.length;
         var _loc2_:int = 0;
         while(_loc2_ < _loc1_)
         {
            _loc3_ = this._queue.shift();
            _loc3_.actorA.boxgame::notifyCollision(_loc3_);
            _loc2_++;
         }
      }
      
      private function getContactNotification(param1:b2Contact) : ContactNotification
      {
         var _loc2_:Point = new Point();
         var _loc3_:b2WorldManifold = new b2WorldManifold();
         param1.GetWorldManifold(_loc3_);
         _loc2_.x = _loc3_.m_points[0].x;
         _loc2_.y = _loc3_.m_points[0].y;
         return new ContactNotification(param1.GetFixtureA(),param1.GetFixtureB(),_loc2_);
      }
   }
}

