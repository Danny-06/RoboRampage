package com.miniclip.scrapattack.actors.insanesaw
{
   import Box2D.Collision.Shapes.b2CircleShape;
   import Box2D.Collision.b2Manifold;
   import Box2D.Common.Math.b2Vec2;
   import Box2D.Dynamics.Contacts.b2ContactEdge;
   import Box2D.Dynamics.Joints.b2RevoluteJoint;
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2Fixture;
   import com.miniclip.box2dgame.actions.Action;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.types.ContactNotification;
   import com.miniclip.scrapattack.actions.Shield;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.Explosion;
   import com.miniclip.scrapattack.actors.LandRobot;
   import com.miniclip.scrapattack.actors.insanesaw.actions.SpinSaw;
   import com.miniclip.scrapattack.actors.robome.RoboMe;
   import com.miniclip.scrapattack.configs.MotionConfig;
   import com.miniclip.scrapattack.fsm.EnemyRobotState;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import com.miniclip.scrapattack.utils.CategoryBits;
   import com.miniclip.terraingame.actors.TerrainActor;
   import flash.geom.Point;
   
   public class InsaneSaw extends LandRobot implements EnemyRobot
   {
      
      protected var _legs:b2Body;
      
      protected var _trunk:b2Body;
      
      protected var _motor:b2RevoluteJoint;
      
      private var _target:Actor;
      
      private var _sawJoint:b2RevoluteJoint;
      
      private var _fsm:InsaneSawStateMachine;
      
      private var _inclinationInertia:Number = 20;
      
      private var _sawBlade:b2Fixture;
      
      private var _terrainNormalCache:Point;
      
      private var _sawConfig:SawConfig;
      
      private var _builder:InsaneSawBuilder;
      
      protected var _sawContact:Boolean = false;
      
      protected var _sawContactInfo:ContactNotification;
      
      private var _bonus:Actor;
      
      public function InsaneSaw(param1:TerrainActor, param2:InsaneSawBuilder, param3:MotionConfig, param4:SawConfig, param5:InsaneSawStateMachine, param6:Actor)
      {
         this._builder = param2;
         var _loc7_:b2FilterData = new b2FilterData();
         _loc7_.categoryBits = CategoryBits.ENEMY;
         _loc7_.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO;
         this._sawConfig = param4;
         super(param1.world,param3,_loc7_);
         var _loc8_:Number = 1 + Math.random() * 0.2 - 0.1;
         motionConfig.walkSpeed *= _loc8_;
         motionConfig.runSpeed *= _loc8_;
         this.terrain = param1;
         symbolID = "InsaneSaw";
         this._fsm = param5;
         this._fsm.setOwner(this);
         this._fsm.changeState(this._fsm.followingState);
         orientation = 1;
         this._bonus = param6;
      }
      
      override public function performAction(param1:Action) : void
      {
         switch(param1.id)
         {
            case Action.TURN:
               this.turn(param1.orientation);
               break;
            case Action.RUN:
               this.walk(param1.orientation * motionConfig.runSpeed);
               break;
            case Action.WALK:
               this.walk(param1.orientation * motionConfig.walkSpeed);
               break;
            case Shield.SHIELD:
               this.setShield((param1 as Shield).shieldOn);
               break;
            case SpinSaw.SPIN_SAW:
               this.setSpinning((param1 as SpinSaw).spinning);
         }
      }
      
      override protected function isOnGround() : Boolean
      {
         return true;
      }
      
      override public function step(param1:Number) : void
      {
         this._fsm.update(1);
         super.step(param1);
         this.clearCache();
         this.alignToTerrain();
         if(this._fsm.currentState == this._fsm.chargingState)
         {
            this.testSawCollision();
         }
      }
      
      private function testSawCollision() : void
      {
         var _loc3_:Actor = null;
         var _loc1_:Boolean = false;
         var _loc2_:b2ContactEdge = this._sawBlade.GetBody().GetContactList();
         while(_loc2_)
         {
            if(_loc2_.contact.GetFixtureA() == this._sawBlade || _loc2_.contact.GetFixtureB() == this._sawBlade)
            {
               _loc3_ = _loc2_.other.GetUserData() as Actor;
               if(_loc3_ is RoboMe)
               {
                  _loc1_ = true;
                  _loc3_.takeDamage(this._sawConfig.sawDamage);
               }
            }
            _loc2_ = _loc2_.next;
         }
         if(!this._sawContact && _loc1_)
         {
            _world.requestSoundEffect(ScrapAttackAudio.INSANE_SAW_SAW_SPINNING);
         }
         else if(this._sawContact && !_loc1_)
         {
            _world.requestSoundEffectStop(ScrapAttackAudio.INSANE_SAW_SAW_SPINNING);
         }
         this._sawContact = _loc1_;
         if(!_loc1_)
         {
            this._sawContactInfo = null;
         }
      }
      
      override protected function onRemovedFromWorld() : void
      {
         super.onRemovedFromWorld();
         _world.requestSoundEffectStop(ScrapAttackAudio.INSANE_SAW_SAW_SPINNING);
      }
      
      override public function takeDamage(param1:Number) : Number
      {
         var _loc2_:Number = (this._fsm.currentState as EnemyRobotState).takeDamage(param1);
         if(_loc2_ > 0)
         {
            _hit = true;
         }
         return super.takeDamage(_loc2_);
      }
      
      override public function getPose() : String
      {
         return (this._fsm.currentState as EnemyRobotState).pose;
      }
      
      override public function setPosition(param1:Point) : void
      {
         this._trunk.SetPosition(new b2Vec2(param1.x,param1.y - 0.6));
         if(this._legs)
         {
            this._legs.SetPosition(new b2Vec2(param1.x,param1.y - 0.6));
         }
      }
      
      override protected function createBodies(param1:b2FilterData) : void
      {
         this._trunk = this._builder.getTrunk(param1);
         this._legs = this._builder.getWheel(param1);
         this._motor = this._builder.getMotor(this._trunk,this._legs);
         this._sawBlade = this._builder.buildSaw(this._trunk);
         addBody(this._trunk);
         addBody(this._legs);
         addJoint(this._motor);
      }
      
      override protected function walk(param1:Number) : void
      {
         var _loc4_:int = 0;
         var _loc2_:Number = 0;
         var _loc3_:Point = this.getTerrainNormal();
         if(_loc3_.x != 0)
         {
            _loc4_ = Math.round(param1 / Math.abs(param1));
            _loc2_ = _loc4_ * Math.abs(_loc3_.x);
            applyImpulse(new Point(_loc2_,0),this.position);
         }
         this._motor.SetMotorSpeed(param1 * motionConfig.wheelRatio);
      }
      
      private function setShield(param1:Boolean) : void
      {
         if(!this._sawBlade)
         {
            return;
         }
         var _loc2_:b2FilterData = this._sawBlade.GetFilterData();
         if(param1)
         {
            _loc2_.categoryBits = CategoryBits.ENEMY;
         }
         else
         {
            _loc2_.categoryBits = CategoryBits.ENEMY_AMMO;
         }
         this._sawBlade.SetFilterData(_loc2_);
      }
      
      private function setSpinning(param1:Boolean) : void
      {
         if(!this._sawBlade)
         {
            return;
         }
         var _loc2_:b2FilterData = this._sawBlade.GetFilterData();
         if(param1)
         {
            _loc2_.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO - CategoryBits.TERRAIN;
         }
         else
         {
            _loc2_.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO - CategoryBits.HERO - CategoryBits.TERRAIN;
         }
         this._sawBlade.SetFilterData(_loc2_);
      }
      
      override protected function onCollision(param1:ContactNotification) : void
      {
         if(param1.fixtureA == this._sawBlade)
         {
            if(param1.actorB is RoboMe)
            {
               this._sawContactInfo = param1;
            }
            if(param1.actorB is Projectile)
            {
               (this._fsm.currentState as EnemyRobotState).takeDamage(0);
            }
         }
         else
         {
            super.onCollision(param1);
         }
      }
      
      override protected function onExplosion() : void
      {
         var _loc1_:Vector.<Actor> = this._builder.getDebris(this);
         var _loc2_:uint = _loc1_.length;
         var _loc3_:int = 0;
         while(_loc3_ < _loc2_)
         {
            _world.addActor(_loc1_[_loc3_]);
            _loc3_++;
         }
         var _loc4_:Explosion = new Explosion(_world,new Point(position.x,position.y - 1),1,1,this);
         _loc4_.setLinearVelocity(this.linearVelocity.clone());
         _world.addActor(_loc4_);
         if(this._bonus)
         {
            this._bonus.setPosition(position.clone());
            _world.addActor(this._bonus);
         }
         super.onExplosion();
      }
      
      protected function getTerrainNormal() : Point
      {
         var _loc2_:b2ContactEdge = null;
         var _loc4_:b2Manifold = null;
         if(this._terrainNormalCache)
         {
            return this._terrainNormalCache;
         }
         var _loc1_:Point = new Point(0,-1);
         var _loc3_:uint = 0;
         _loc2_ = this._legs.GetContactList();
         while(_loc2_)
         {
            if(_loc2_.other.GetUserData() is TerrainActor)
            {
               if(_loc2_.contact.IsTouching())
               {
                  _loc4_ = _loc2_.contact.GetManifold();
                  if(_loc4_.m_localPlaneNormal.x != 0)
                  {
                     _loc1_ = b2Vect2Point(_loc4_.m_localPlaneNormal);
                  }
               }
            }
            _loc3_++;
            _loc2_ = _loc2_.next;
         }
         this._terrainNormalCache = _loc1_;
         return _loc1_;
      }
      
      private function clearCache() : void
      {
         this._terrainNormalCache = null;
      }
      
      private function turn(param1:int) : void
      {
         if(param1 != orientation)
         {
            this.orientation = param1;
            (this._sawBlade.GetShape() as b2CircleShape).SetLocalPosition(new b2Vec2(param1 * 1.1,-1.7));
         }
      }
      
      private function alignToTerrain() : void
      {
         var _loc1_:Point = this.getTerrainNormal();
         var _loc2_:Number = Math.atan2(_loc1_.y,_loc1_.x);
         _loc2_ += Math.PI / 2;
         if(_loc2_ > 0.75)
         {
            _loc2_ = 0.75;
         }
         if(_loc2_ < -0.755)
         {
            _loc2_ = -0.75;
         }
         var _loc3_:Number = this._trunk.GetAngle();
         var _loc4_:Number = _loc2_ - _loc3_;
         this._trunk.SetAngle(_loc3_ + _loc4_ / this._inclinationInertia);
      }
      
      public function get target() : Actor
      {
         return this._target;
      }
      
      public function set target(param1:Actor) : void
      {
         this._target = param1;
      }
      
      public function get motorSpeed() : Number
      {
         if(!this._motor)
         {
            return 0;
         }
         return this._motor.GetMotorSpeed();
      }
      
      public function get motorAngle() : Number
      {
         if(!this._motor)
         {
            return 0;
         }
         return this._motor.GetJointAngle();
      }
      
      public function set health(param1:Number) : void
      {
         _health = param1;
      }
      
      public function get sawConfig() : SawConfig
      {
         return this._sawConfig;
      }
      
      public function get sawContact() : Boolean
      {
         return this._sawContact;
      }
      
      public function get sawContactInfo() : ContactNotification
      {
         return this._sawContactInfo;
      }
   }
}

