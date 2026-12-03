package com.miniclip.scrapattack.actors.bosses
{
   import Box2D.Dynamics.Contacts.b2ContactEdge;
   import Box2D.Dynamics.b2Fixture;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.types.ContactNotification;
   import com.miniclip.scrapattack.actors.robome.RoboMe;
   
   public class BossSaw
   {
      
      private var _fixture:b2Fixture;
      
      private var _sawContact:Boolean = false;
      
      private var _sawContactInfo:ContactNotification;
      
      private var _world:World;
      
      private var _damage:Number;
      
      public function BossSaw(param1:b2Fixture, param2:Number = 10)
      {
         super();
         this._damage = param2;
         this._fixture = param1;
         this._world = (this._fixture.GetBody().GetUserData() as Actor).world;
      }
      
      public function step(param1:Number) : void
      {
         if(this.turnedOn)
         {
            this.testCollision();
         }
      }
      
      private function testCollision() : void
      {
         var _loc3_:Actor = null;
         var _loc1_:Boolean = false;
         var _loc2_:b2ContactEdge = this._fixture.GetBody().GetContactList();
         while(_loc2_)
         {
            if(_loc2_.contact.GetFixtureA() == this._fixture || _loc2_.contact.GetFixtureB() == this._fixture)
            {
               _loc3_ = _loc2_.other.GetUserData() as Actor;
               if(_loc3_ is RoboMe)
               {
                  _loc1_ = true;
                  _loc3_.takeDamage(this._damage);
               }
            }
            _loc2_ = _loc2_.next;
         }
         if(!(!this._sawContact && _loc1_))
         {
            if(this._sawContact && !_loc1_)
            {
            }
         }
         this._sawContact = _loc1_;
         if(!_loc1_)
         {
            this._sawContactInfo = null;
         }
      }
      
      public function get turnedOn() : Boolean
      {
         return true;
      }
      
      public function get fixture() : b2Fixture
      {
         return this._fixture;
      }
      
      public function getContactInfo() : ContactNotification
      {
         return this._sawContactInfo;
      }
      
      public function setContactInfo(param1:ContactNotification) : void
      {
         this._sawContactInfo = param1;
      }
   }
}

