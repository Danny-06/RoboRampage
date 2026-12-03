package com.miniclip.scrapattack.actors.crazygun
{
   import Box2D.Collision.b2Manifold;
   import Box2D.Common.Math.b2Vec2;
   import Box2D.Dynamics.Contacts.b2ContactEdge;
   import Box2D.Dynamics.Joints.b2RevoluteJoint;
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2FilterData;
   import com.miniclip.box2dgame.actions.Action;
   import com.miniclip.box2dgame.actions.Shoot;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.types.ContactNotification;
   import com.miniclip.scrapattack.actions.Aim;
   import com.miniclip.scrapattack.actors.CageActor;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.Explosion;
   import com.miniclip.scrapattack.actors.LandRobot;
   import com.miniclip.scrapattack.configs.MotionConfig;
   import com.miniclip.scrapattack.fsm.EnemyRobotState;
   import com.miniclip.scrapattack.gadgets.Granade;
   import com.miniclip.scrapattack.gadgets.Gun;
   import com.miniclip.scrapattack.utils.CategoryBits;
   import com.miniclip.scrapattack.utils.Materials;
   import com.miniclip.terraingame.actors.TerrainActor;
   import flash.geom.Point;
   
   public class CrazyGun extends LandRobot implements EnemyRobot
   {
      
      protected var _trunk:b2Body;
      
      protected var _wheelA:b2Body;
      
      protected var _wheelB:b2Body;
      
      protected var _motorA:b2RevoluteJoint;
      
      protected var _motorB:b2RevoluteJoint;
      
      private var _target:Actor;
      
      private var _fsm:CrazyGunStateMachine;
      
      private var _inclinationInertia:Number = 20;
      
      private var _terrainNormalCache:Point;
      
      private var _wheelsBase:b2Body;
      
      private var _waistJoint:b2RevoluteJoint;
      
      private var _builder:CrazyGunBuilder;
      
      private var _crazyGunConfig:CrazyGunConfig;
      
      private var _weapon:Gun;
      
      private var _targetWeaponAngle:Number = 0;
      
      private var _bonus:Actor;
      
      private var _cage:CageActor;
      
      public function CrazyGun(param1:TerrainActor, param2:CageActor, param3:CrazyGunBuilder, param4:MotionConfig, param5:CrazyGunConfig, param6:CrazyGunStateMachine, param7:Actor)
      {
         this._builder = param3;
         this._cage = param2;
         var _loc8_:b2FilterData = new b2FilterData();
         _loc8_.categoryBits = CategoryBits.ENEMY;
         _loc8_.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO;
         super(param1.world,param4,_loc8_);
         this.terrain = param1;
         symbolID = "crazygun.CrazyGun";
         this._crazyGunConfig = param5;
         this._fsm = param6;
         this._fsm.setOwner(this);
         this._fsm.changeState(this._fsm.followingState);
         orientation = 1;
         _health = 50;
         this._weapon = this._builder.getWeapon(this);
         _gadgets.push(this._weapon);
         this._bonus = param7;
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
            case Aim.AIM:
               this.aim((param1 as Aim).target);
               break;
            case Action.SHOOT:
               this.shoot((param1 as Shoot).target);
               break;
            case Action.STOP_SHOOTING:
               this.stopShooting();
         }
      }
      
      public function canRetreat() : Boolean
      {
         var _loc1_:Boolean = true;
         if(this.position.x < this._cage.rectangle.left + 2.5)
         {
            _loc1_ = false;
         }
         if(this.position.x > this._cage.rectangle.right - 2.5)
         {
            _loc1_ = false;
         }
         return _loc1_;
      }
      
      private function turn(param1:int) : void
      {
         if(param1 != orientation)
         {
            this.orientation = param1;
         }
      }
      
      override public function step(param1:Number) : void
      {
         this._fsm.update(1);
         super.step(param1);
         this.clearCache();
         this._aim();
      }
      
      private function clearCache() : void
      {
         this._terrainNormalCache = null;
      }
      
      override public function getPose() : String
      {
         return (this._fsm.currentState as EnemyRobotState).pose;
      }
      
      private function shoot(param1:Point) : void
      {
         this.aim(param1);
         this._weapon.activate(param1);
      }
      
      protected function stopShooting() : void
      {
         this._weapon.stopShooting();
      }
      
      private function aim(param1:Point) : void
      {
         var _loc2_:Point = param1.subtract(this._weapon.position.add(this.position));
         this._targetWeaponAngle = Math.atan2(_loc2_.y,_loc2_.x);
         this._targetWeaponAngle %= Math.PI * 2;
      }
      
      private function _aim() : void
      {
         this._weapon.angle = this.interpolateAngles(this._weapon.angle,this._targetWeaponAngle,0.1);
      }
      
      public function throwGranade() : void
      {
         var _loc1_:b2FilterData = new b2FilterData();
         _loc1_.categoryBits = CategoryBits.ENEMY_AMMO;
         _loc1_.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO;
         var _loc2_:Explosion = new Explosion(this.world,this.position,3,600,this);
         var _loc3_:Projectile = new Granade(_world,null,null,Materials.GRANADE,_loc1_,_loc2_);
         _loc3_.symbolID = "crazygun.Granade";
         _loc3_.setPosition(this.position.add(new Point(0,-76 / 30)));
         _loc3_.setLinearVelocity(new Point(orientation * 5,-5));
         _world.addActor(_loc3_);
      }
      
      private function interpolateAngles(param1:Number, param2:Number, param3:Number) : Number
      {
         var _loc4_:Number = Math.sin(param1);
         var _loc5_:Number = Math.cos(param1);
         var _loc6_:Number = Math.sin(param2);
         var _loc7_:Number = Math.cos(param2);
         return Math.atan2(_loc4_ - (_loc4_ - _loc6_) * param3,_loc5_ - (_loc5_ - _loc7_) * param3);
      }
      
      override protected function walk(param1:Number) : void
      {
         this._motorA.SetMotorSpeed(param1 * motionConfig.wheelRatio);
         this._motorB.SetMotorSpeed(param1 * motionConfig.wheelRatio);
      }
      
      override protected function isOnGround() : Boolean
      {
         var _loc1_:Boolean = this.isWheelOnGround(this._wheelA);
         if(!_loc1_)
         {
            _loc1_ = this.isWheelOnGround(this._wheelB);
         }
         return _loc1_;
      }
      
      override protected function onCollision(param1:ContactNotification) : void
      {
         super.onCollision(param1);
         if(param1.actorB is CageActor)
         {
            orientation = -orientation;
         }
      }
      
      override public function takeDamage(param1:Number) : Number
      {
         if(param1 > 0)
         {
            _hit = true;
         }
         return super.takeDamage(param1);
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
         var _loc4_:Explosion = new Explosion(_world,new Point(position.x,position.y - 1),2,1,null);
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
         var _loc5_:b2Manifold = null;
         if(this._terrainNormalCache)
         {
            return this._terrainNormalCache;
         }
         var _loc1_:Point = new Point(0,-1);
         var _loc3_:b2Body = orientation == 1 ? this._wheelB : this._wheelA;
         var _loc4_:uint = 0;
         _loc2_ = _loc3_.GetContactList();
         while(_loc2_)
         {
            if(_loc2_.other.GetUserData() is TerrainActor)
            {
               if(_loc2_.contact.IsTouching())
               {
                  _loc5_ = _loc2_.contact.GetManifold();
                  if(_loc5_.m_localPlaneNormal.x != 0)
                  {
                     _loc1_ = b2Vect2Point(_loc5_.m_localPlaneNormal);
                  }
               }
            }
            _loc4_++;
            _loc2_ = _loc2_.next;
         }
         this._terrainNormalCache = _loc1_;
         return _loc1_;
      }
      
      override protected function createBodies(param1:b2FilterData) : void
      {
         this._trunk = this._builder.getTrunk(param1);
         this._wheelsBase = this._builder.getBase(param1);
         this._wheelA = this._builder.getWheel(param1);
         this._wheelB = this._builder.getWheel(param1);
         this._motorA = this._builder.createMotor(this._wheelsBase,this._wheelA,-1);
         this._motorB = this._builder.createMotor(this._wheelsBase,this._wheelB,1);
         this._waistJoint = this._builder.createWaistJoint(this._wheelsBase,this._trunk);
         addBody(this._trunk);
         addBody(this._wheelsBase);
         addBody(this._wheelA);
         addBody(this._wheelB);
         addJoint(this._motorA);
         addJoint(this._motorB);
         addJoint(this._waistJoint);
      }
      
      private function isWheelOnGround(param1:b2Body) : Boolean
      {
         var _loc3_:Actor = null;
         var _loc2_:Boolean = false;
         var _loc4_:b2ContactEdge = param1.GetContactList();
         while(_loc4_)
         {
            _loc3_ = _loc4_.other.GetUserData() as Actor;
            if(!(_loc3_ is Projectile) && !(_loc3_ is CageActor) && _loc4_.contact.IsTouching())
            {
               _loc2_ = true;
            }
            _loc4_ = _loc4_.next;
         }
         return _loc2_;
      }
      
      public function get weapon() : Gun
      {
         return this._weapon;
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
         if(!this._motorA)
         {
            return 0;
         }
         return this._motorA.GetMotorSpeed();
      }
      
      public function get wheelAngleA() : Number
      {
         if(!this._motorA)
         {
            return 0;
         }
         return this._motorA.GetJointAngle();
      }
      
      public function get wheelAngleB() : Number
      {
         if(!this._motorB)
         {
            return 0;
         }
         return this._motorB.GetJointAngle();
      }
      
      public function get baseAngle() : Number
      {
         if(!this._waistJoint)
         {
            return 0;
         }
         return this._waistJoint.GetJointAngle();
      }
      
      public function get crazyGunConfig() : CrazyGunConfig
      {
         return this._crazyGunConfig;
      }
      
      public function get weaponAngle() : Number
      {
         return this._weapon.angle;
      }
      
      public function set health(param1:Number) : void
      {
         _health = param1;
      }
      
      override public function setPosition(param1:Point) : void
      {
         if(this._trunk)
         {
            this._trunk.SetPosition(new b2Vec2(param1.x,param1.y - 0.6));
         }
         if(this._wheelsBase)
         {
            this._wheelsBase.SetPosition(new b2Vec2(param1.x,param1.y - 0.6));
         }
         if(this._wheelA)
         {
            this._wheelA.SetPosition(new b2Vec2(param1.x - 0.5,param1.y - 0.6));
         }
         if(this._wheelB)
         {
            this._wheelB.SetPosition(new b2Vec2(param1.x + 0.5,param1.y - 0.6));
         }
      }
      
      override public function applyImpulse(param1:Point, param2:Point) : void
      {
         var _loc5_:b2Body = null;
         var _loc3_:int = int(_bodies.length);
         var _loc4_:int = 0;
         while(_loc4_ < _loc3_)
         {
            _loc5_ = _bodies[_loc4_];
            _loc5_.ApplyImpulse(point2b2Vect2(param1),point2b2Vect2(param2));
            _loc4_++;
         }
      }
      
      override public function setLinearVelocity(param1:Point) : void
      {
         super.setLinearVelocity(param1);
      }
   }
}

