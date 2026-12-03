package com.miniclip.scrapattack.actors.robome
{
   import Box2D.Common.Math.b2Vec2;
   import Box2D.Dynamics.Contacts.b2ContactEdge;
   import Box2D.Dynamics.Joints.b2RevoluteJoint;
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2Fixture;
   import com.miniclip.box2dgame.actions.Action;
   import com.miniclip.box2dgame.actions.Shoot;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.events.SoundMessage;
   import com.miniclip.box2dgame.events.TextMessage;
   import com.miniclip.box2dgame.types.ContactNotification;
   import com.miniclip.scrapattack.actions.Aim;
   import com.miniclip.scrapattack.actions.ChangeWeapon;
   import com.miniclip.scrapattack.actions.Duck;
   import com.miniclip.scrapattack.actions.JetPackAction;
   import com.miniclip.scrapattack.actors.CageActor;
   import com.miniclip.scrapattack.actors.LandRobot;
   import com.miniclip.scrapattack.actors.robome.states.Ducking;
   import com.miniclip.scrapattack.actors.robome.states.Jumping;
   import com.miniclip.scrapattack.actors.robome.states.Running;
   import com.miniclip.scrapattack.actors.robome.states.Standing;
   import com.miniclip.scrapattack.actors.robomedefeated.RoboMeDefeated;
   import com.miniclip.scrapattack.awards.AwardsManager;
   import com.miniclip.scrapattack.configs.JumpConfig;
   import com.miniclip.scrapattack.configs.MotionConfig;
   import com.miniclip.scrapattack.controllers.CharacterController;
   import com.miniclip.scrapattack.fsm.RobotState;
   import com.miniclip.scrapattack.gadgets.Bullet;
   import com.miniclip.scrapattack.gadgets.JetPack;
   import com.miniclip.scrapattack.gadgets.UpgradeableGun;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import com.miniclip.scrapattack.utils.CategoryBits;
   import flash.geom.Point;
   import flash.utils.getTimer;
   
   public class RoboMe extends LandRobot
   {
      
      private const BULLET_DODGER_MILISECONDS:Number = 120000;
      
      protected var _legs:b2Body;
      
      protected var _trunk:b2Body;
      
      protected var _motor:b2RevoluteJoint;
      
      protected var _jetpack:JetPack;
      
      private var _weapon:UpgradeableGun;
      
      private var _inventory:Vector.<UpgradeableGun>;
      
      private var _fsm:RoboMeStateMachine;
      
      private var _jumpConfig:JumpConfig;
      
      protected var _controller:CharacterController;
      
      private var _builder:RoboMeBuilder;
      
      private var _headFixture:b2Fixture;
      
      private var _lastHitTimestamp:Number;
      
      private var _done:Boolean = false;
      
      public var immortal:Boolean;
      
      public function RoboMe(param1:RoboMeBuilder, param2:CharacterController, param3:MotionConfig, param4:JumpConfig, param5:RoboMeStateMachine)
      {
         this._builder = param1;
         var _loc6_:b2FilterData = new b2FilterData();
         _loc6_.categoryBits = CategoryBits.HERO;
         _loc6_.maskBits = CategoryBits.ALL - CategoryBits.HERO_AMMO;
         this._jumpConfig = param4;
         super(param1.world,param3,_loc6_);
         symbolID = "RoboMe";
         this._fsm = param5;
         this._fsm.setOwner(this);
         this._fsm.changeToJumping();
         this._controller = param2;
         this._controller.setCharacter(this);
         this._inventory = this._builder.getInventory(this);
         this.selectWeapon(0);
         this.resetLastHitTimestamp();
      }
      
      public function destroy() : void
      {
         this._legs = null;
         this._trunk = null;
         this._motor = null;
         this._jetpack = null;
         this._weapon = null;
         this._fsm = null;
         this._jumpConfig = null;
         this._builder = null;
         this._headFixture = null;
      }
      
      override public function step(param1:Number) : void
      {
         if(this._controller)
         {
            this._controller.step(param1);
         }
         super.step(param1);
         this._fsm.update();
         var _loc2_:int = getTimer();
         var _loc3_:Number = _loc2_ - this._lastHitTimestamp;
         if(_loc3_ > this.BULLET_DODGER_MILISECONDS)
         {
            if(_health > 0)
            {
               _world.giveAward(AwardsManager.AWARD_BULLET_DODGER);
            }
            this._lastHitTimestamp = _loc2_;
         }
      }
      
      override public function takeDamage(param1:Number) : Number
      {
         if(param1 > 0)
         {
            _hit = true;
            this.resetLastHitTimestamp();
         }
         var _loc2_:Number = _health;
         var _loc3_:Number = super.takeDamage(param1);
         if(_loc2_ > 1000 && _loc3_ <= 1000)
         {
            _world.requestSoundEffect(ScrapAttackAudio.VOICE_ENERGY_LOW);
            _world.requestMessage(new TextMessage(2,"ENERGY LOW",""));
         }
         return _loc3_;
      }
      
      override protected function checkHealth() : void
      {
         if(this.immortal)
         {
            if(_health <= 0)
            {
               _world.requestMessage(new TextMessage(5,"RE-BIRTH!",""));
               this.restoreHealth(5000);
            }
         }
         else
         {
            super.checkHealth();
         }
      }
      
      public function resetLastHitTimestamp() : void
      {
         this._lastHitTimestamp = getTimer();
      }
      
      override public function restoreHealth(param1:Number) : Number
      {
         if(_health <= 1000)
         {
            _world.giveAward(AwardsManager.AWARD_CLOSE_CALL);
         }
         return super.restoreHealth(param1);
      }
      
      override public function performAction(param1:Action) : void
      {
         var _loc2_:int = 0;
         var _loc3_:Boolean = false;
         switch(param1.id)
         {
            case ChangeWeapon.CHANGE_WEAPON:
               _loc2_ = (param1 as ChangeWeapon).offset;
               this.changeWeapon(_loc2_);
               break;
            case Aim.AIM:
               this.aim((param1 as Aim).target);
               break;
            case Action.WALK:
               this.walk(param1.orientation * motionConfig.walkSpeed);
               break;
            case Action.JUMP:
               this.jump(new Point(0,-this.jumpConfig.speed));
               break;
            case Duck.DUCK:
               this.duck();
               break;
            case Action.STAND:
               this.stand();
               break;
            case Action.STOP_SHOOTING:
               this.stopShooting();
               break;
            case Action.SHOOT:
               this.shoot((param1 as Shoot).target);
               break;
            case JetPackAction.JETPACK:
               _loc3_ = (param1 as JetPackAction).activated;
               this._jetpack.activate(_loc3_);
         }
      }
      
      public function debugUpgradeWeapon(param1:int, param2:int) : void
      {
         if(param1 <= this._inventory.length - 1)
         {
            this._inventory[param1].upgradeToLevel(param2);
         }
      }
      
      public function enableWeapon(param1:int) : void
      {
         if(param1 <= this._inventory.length - 1)
         {
            this._inventory[param1].upgradeToLevel(1);
         }
      }
      
      public function upgradeWeapon(param1:int = -1) : Boolean
      {
         var _loc3_:UpgradeableGun = null;
         var _loc4_:uint = 0;
         var _loc5_:String = null;
         var _loc2_:Boolean = false;
         if(param1 == -1)
         {
            param1 = this._inventory.indexOf(this._weapon);
         }
         if(param1 <= this._inventory.length - 1)
         {
            _loc3_ = this._inventory[param1];
            _loc4_ = _loc3_.upgradeLevel + 1;
            _loc2_ = _loc3_.upgradeToLevel(_loc4_);
            _loc5_ = _loc3_.symbolID;
            if(_loc5_ == "MachineGun")
            {
               _loc5_ = "Minigun";
            }
            if(_loc4_ == 1)
            {
               _world.requestMessage(new TextMessage(2,_loc5_,""));
               _world.requestMessage(new SoundMessage(SoundMessage.SOUND,0,"Voice" + _loc3_.symbolID,0,500));
            }
            else if(_loc4_ < 4)
            {
               _world.requestMessage(new TextMessage(2,_loc5_ + " upgrade",""));
               _world.requestMessage(new SoundMessage(SoundMessage.SOUND,0,"Voice" + _loc3_.symbolID + "Upgrade",0,500));
            }
         }
         return _loc2_;
      }
      
      private function changeWeapon(param1:int) : void
      {
         var _loc2_:int = this.activeInventory.indexOf(this._weapon);
         _loc2_ += param1;
         if(_loc2_ < 0)
         {
            _loc2_ = this.activeInventory.length - 1;
         }
         if(_loc2_ > this.activeInventory.length - 1)
         {
            _loc2_ = 0;
         }
         var _loc3_:UpgradeableGun = this.activeInventory[_loc2_];
         var _loc4_:int = this.inventory.indexOf(_loc3_);
         this.selectWeapon(_loc4_);
      }
      
      public function selectWeapon(param1:int) : void
      {
         var _loc3_:int = 0;
         var _loc2_:UpgradeableGun = this.inventory[param1];
         if(Boolean(this._weapon) && this._weapon == _loc2_)
         {
            return;
         }
         if(_loc2_.upgradeLevel > 0)
         {
            if(this._weapon)
            {
               this._weapon.switchToAnotherWeapon();
            }
            _loc3_ = _gadgets.indexOf(this._weapon);
            if(_loc3_ >= 0)
            {
               _gadgets.splice(_loc3_,1);
            }
            _gadgets.push(_loc2_);
            this._weapon = _loc2_;
            this._weapon.switchToThisWeapon();
         }
      }
      
      override protected function isOnGround() : Boolean
      {
         var _loc3_:Actor = null;
         var _loc1_:Boolean = false;
         var _loc2_:b2ContactEdge = this._legs.GetContactList();
         while(_loc2_)
         {
            _loc3_ = _loc2_.other.GetUserData() as Actor;
            if(!(_loc3_ is Projectile) && !(_loc3_ is CageActor) && _loc2_.contact.IsTouching())
            {
               _loc1_ = true;
            }
            _loc2_ = _loc2_.next;
         }
         return _loc1_;
      }
      
      override protected function createBodies(param1:b2FilterData) : void
      {
         this._trunk = this._builder.getTrunk(param1);
         addBody(this._trunk);
         this._legs = this._builder.getLegs(param1);
         addBody(this._legs);
         this._motor = this._builder.getMotor(this._trunk,this._legs);
         addJoint(this._motor);
         this._jetpack = this._builder.getJetPack();
         this._jetpack.attachTo(this);
         _gadgets.push(this._jetpack);
         this._headFixture = this._builder.getHeadFromBody(this._trunk);
      }
      
      protected function duck() : void
      {
         this._fsm.changeToDucking();
         this._motor.SetMotorSpeed(0);
         this._legs.SetActive(false);
         this._done = false;
      }
      
      protected function stand() : void
      {
         this._legs.SetActive(true);
         if(this._fsm.currentState is Running || this._fsm.currentState is Ducking)
         {
            this._fsm.changeToStanding();
         }
         this._motor.SetMotorSpeed(0);
      }
      
      protected function aim(param1:Point) : void
      {
         var _loc2_:Number = param1.x - this.weapon.position.x - position.x;
         var _loc3_:Number = param1.y - this.weapon.position.y - position.y;
         this._weapon.angle = Math.atan2(_loc3_,_loc2_);
         this._weapon.target = param1;
      }
      
      override protected function walk(param1:Number) : void
      {
         var _loc2_:Number = 0;
         if(this._fsm.currentState is Ducking || this._fsm.currentState is Standing)
         {
            this._fsm.changeToRunning();
            _loc2_ = 0;
         }
         if(this._fsm.currentState is Running)
         {
            this._motor.SetMotorSpeed(param1 * motionConfig.wheelRatio);
            _loc2_ = 0;
         }
         else if(this._fsm.currentState is Jumping)
         {
            _loc2_ = this.jumpConfig.airwalkRatio;
         }
         if(_loc2_ != 0)
         {
            applyImpulse(new Point(param1 * _loc2_,0),this.position);
         }
         limitHorizontalSpeed(motionConfig.speedLimit);
      }
      
      protected function jump(param1:Point) : Boolean
      {
         this._fsm.changeToJumping();
         if(!onGround)
         {
            return false;
         }
         this._jetpack.topUp();
         var _loc2_:b2Vec2 = this._trunk.GetLinearVelocity();
         this._trunk.SetLinearVelocity(new b2Vec2(_loc2_.x,param1.y));
         return true;
      }
      
      protected function shoot(param1:Point) : void
      {
         this.aim(param1);
         this._weapon.activate(param1);
      }
      
      override protected function onCollision(param1:ContactNotification) : void
      {
         super.onCollision(param1);
         if(param1.actorB is Bullet)
         {
            _world.requestSoundEffect(ScrapAttackAudio.ROBO_ME_HURT_01);
         }
      }
      
      override public function preventTerrainTunneling(param1:Number) : void
      {
      }
      
      protected function stopShooting() : void
      {
         this._weapon.stopShooting();
      }
      
      override protected function onExplosion() : void
      {
         super.onExplosion();
         this.stopShooting();
         this._jetpack.activate(false);
         var _loc1_:RoboMeDefeated = new RoboMeDefeated(this.world,this.position.clone());
         _world.addActor(_loc1_);
      }
      
      public function get weapon() : UpgradeableGun
      {
         return this._weapon;
      }
      
      public function get currentState() : RobotState
      {
         return this._fsm.currentState as RobotState;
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
      
      override public function setPosition(param1:Point) : void
      {
         this._trunk.SetPosition(new b2Vec2(param1.x,param1.y - 0.6));
         if(this._legs)
         {
            this._legs.SetPosition(new b2Vec2(param1.x,param1.y - 0.6));
         }
      }
      
      public function get jetpack() : JetPack
      {
         return this._jetpack;
      }
      
      public function get jumpConfig() : JumpConfig
      {
         return this._jumpConfig;
      }
      
      public function get buildScale() : Number
      {
         return this._builder.scale;
      }
      
      public function set health(param1:Number) : void
      {
         _health = param1;
      }
      
      public function get inventory() : Vector.<UpgradeableGun>
      {
         return this._inventory;
      }
      
      public function get activeInventory() : Vector.<UpgradeableGun>
      {
         var _loc4_:UpgradeableGun = null;
         var _loc1_:Vector.<UpgradeableGun> = new Vector.<UpgradeableGun>();
         var _loc2_:uint = this._inventory.length;
         var _loc3_:int = 0;
         while(_loc3_ < _loc2_)
         {
            _loc4_ = this._inventory[_loc3_];
            if(_loc4_.upgradeLevel > 0)
            {
               _loc1_.push(_loc4_);
            }
            _loc3_++;
         }
         return _loc1_;
      }
   }
}

