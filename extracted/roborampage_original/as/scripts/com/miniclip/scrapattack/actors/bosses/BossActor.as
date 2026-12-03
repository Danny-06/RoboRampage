package com.miniclip.scrapattack.actors.bosses
{
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2Fixture;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.types.ContactNotification;
   import com.miniclip.scrapattack.actors.BaseRobot;
   import com.miniclip.scrapattack.actors.CageActor;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.Explosion;
   import com.miniclip.scrapattack.actors.bosses.states.BossState;
   import com.miniclip.scrapattack.fsm.EnemyRobotState;
   import com.miniclip.scrapattack.utils.CategoryBits;
   import com.miniclip.scrapattack.utils.RobotFactory;
   import com.miniclip.terraingame.actors.TerrainActor;
   import flash.geom.Point;
   import flash.utils.Dictionary;
   
   public class BossActor extends BaseRobot implements EnemyRobot
   {
      
      private var _builder:BossBuilder;
      
      private var _bossConfig:BossConfig;
      
      private var _bonus:Actor;
      
      private var _fsm:BossStateMachine;
      
      private var _target:Actor;
      
      private var _cage:CageActor;
      
      private var _shSawRight:BossShoulderSaw;
      
      private var _shSawLeft:BossShoulderSaw;
      
      private var _mainSaw:BossSaw;
      
      private var _weaponDictionary:Dictionary;
      
      private var _robotFactory:RobotFactory;
      
      private var _hatchFixture:b2Fixture;
      
      public function BossActor(param1:TerrainActor, param2:CageActor, param3:BossBuilder, param4:BossConfig, param5:BossStateMachine, param6:Actor, param7:RobotFactory)
      {
         this._cage = param2;
         this._builder = param3;
         this._bossConfig = param4;
         var _loc8_:b2FilterData = new b2FilterData();
         _loc8_.categoryBits = CategoryBits.ENEMY;
         _loc8_.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO - CategoryBits.TERRAIN - CategoryBits.CAGE;
         super(param1.world,_loc8_);
         this.symbolID = "Boss";
         this.terrain = param1;
         this._fsm = param5;
         this._fsm.setOwner(this);
         this._fsm.changeState(this._fsm.normalState);
         this._bonus = param6;
         this._robotFactory = param7;
      }
      
      override public function step(param1:Number) : void
      {
         super.step(param1);
         this._shSawRight.step(param1);
         this._shSawLeft.step(param1);
         if(this._mainSaw)
         {
            this._mainSaw.step(param1);
         }
         this._fsm.update(param1);
      }
      
      override public function takeDamage(param1:Number) : Number
      {
         if(param1 > 0)
         {
            _hit = true;
         }
         return super.takeDamage(param1);
      }
      
      override public function getPose() : String
      {
         return (this._fsm.currentState as EnemyRobotState).pose;
      }
      
      override protected function onCollision(param1:ContactNotification) : void
      {
         if(param1.actorB == this.target)
         {
            if(param1.fixtureA == this._shSawLeft.fixture)
            {
               this._shSawLeft.setContactInfo(param1);
            }
            if(param1.fixtureA == this._shSawRight.fixture)
            {
               this._shSawRight.setContactInfo(param1);
            }
            if(this._mainSaw)
            {
               if(param1.fixtureA == this._mainSaw.fixture)
               {
                  this._mainSaw.setContactInfo(param1);
               }
            }
         }
         super.onCollision(param1);
      }
      
      override protected function onExplosion() : void
      {
         var _loc4_:Explosion = null;
         if(_bodies.length < 1)
         {
            return;
         }
         var _loc1_:Vector.<Actor> = this._builder.getDebris(this);
         var _loc2_:uint = _loc1_.length;
         var _loc3_:int = 0;
         while(_loc3_ < _loc2_)
         {
            _world.addActor(_loc1_[_loc3_]);
            _loc3_++;
         }
         var _loc5_:Array = [];
         _loc5_.push(new Point(0,-1.5));
         _loc5_.push(new Point(-2.5,1));
         _loc5_.push(new Point(2.5,1));
         _loc5_.push(new Point(0,1.5));
         var _loc6_:int = 0;
         while(_loc6_ < _loc5_.length)
         {
            _loc4_ = new Explosion(_world,_loc5_[_loc6_].add(position),2,1,null);
            _loc4_.setLinearVelocity(this.linearVelocity.clone());
            _world.addActor(_loc4_);
            _loc6_++;
         }
         if(this._bonus)
         {
            this._bonus.setPosition(position.clone());
            _world.addActor(this._bonus);
         }
         super.onExplosion();
      }
      
      override protected function createBodies(param1:b2FilterData) : void
      {
         var _loc2_:b2Body = addBody(this._builder.getBody(param1));
         this._hatchFixture = this._builder.getHatchFixture(_loc2_);
         this._shSawRight = this._builder.getShoulderSawLeft(_loc2_);
         this._shSawLeft = this._builder.getShoulderSawRight(_loc2_);
      }
      
      public function poopEnemy() : void
      {
      }
      
      public function deployWeapon(param1:int) : b2Fixture
      {
         var _loc2_:b2Fixture = null;
         if(!this._weaponDictionary)
         {
            this._weaponDictionary = new Dictionary(false);
         }
         if(!this._weaponDictionary[param1])
         {
            _loc2_ = this._builder.addWeapon(_bodies[0],param1);
            this._mainSaw = new BossSaw(_loc2_,7);
            this._weaponDictionary[param1] = _loc2_;
         }
         return this._weaponDictionary[param1];
      }
      
      public function retractWeapon(param1:int) : void
      {
         var _loc2_:b2Fixture = this._weaponDictionary[param1];
         if(_loc2_)
         {
            this._builder.removeWeapon(_bodies[0],_loc2_);
         }
         this._weaponDictionary[param1] = null;
         if(param1 == BossWeapons.SAW)
         {
            this._mainSaw = null;
         }
      }
      
      public function get target() : Actor
      {
         return this._target;
      }
      
      public function set target(param1:Actor) : void
      {
         this._target = param1;
      }
      
      public function set health(param1:Number) : void
      {
         _health = param1;
      }
      
      public function get cage() : CageActor
      {
         return this._cage;
      }
      
      public function get shoulderSawRight() : BossShoulderSaw
      {
         return this._shSawRight;
      }
      
      public function get shoulderSawLeft() : BossShoulderSaw
      {
         return this._shSawLeft;
      }
      
      public function get currentState() : BossState
      {
         return this._fsm.currentState as BossState;
      }
      
      public function get builder() : BossBuilder
      {
         return this._builder;
      }
      
      public function get bossConfig() : BossConfig
      {
         return this._bossConfig;
      }
      
      public function get robotFactory() : RobotFactory
      {
         return this._robotFactory;
      }
      
      public function get hatchFixture() : b2Fixture
      {
         return this._hatchFixture;
      }
   }
}

