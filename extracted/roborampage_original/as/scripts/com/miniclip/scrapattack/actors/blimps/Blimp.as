package com.miniclip.scrapattack.actors.blimps
{
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2Fixture;
   import com.miniclip.box2dgame.actions.Action;
   import com.miniclip.box2dgame.actions.Fly;
   import com.miniclip.box2dgame.actions.Shoot;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.types.ContactNotification;
   import com.miniclip.box2dgame.utils.BodyUtils;
   import com.miniclip.scrapattack.actions.Aim;
   import com.miniclip.scrapattack.actions.Shield;
   import com.miniclip.scrapattack.actors.BaseRobot;
   import com.miniclip.scrapattack.actors.CageActor;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.Explosion;
   import com.miniclip.scrapattack.configs.FlyingConfig;
   import com.miniclip.scrapattack.fsm.EnemyRobotState;
   import com.miniclip.scrapattack.gadgets.Gun;
   import com.miniclip.scrapattack.utils.CategoryBits;
   import com.miniclip.terraingame.actors.TerrainActor;
   import flash.geom.Point;
   import flash.geom.Rectangle;
   
   public class Blimp extends BaseRobot implements EnemyRobot
   {
      
      private var _targetWeaponAngle:Number = 1.5707963267948966;
      
      private var _weapon:Gun;
      
      private var _target:Actor;
      
      private var _fsm:BlimpStateMachine;
      
      private var _navigator:BlimpNavigator;
      
      private var _thrusterAngle:Number = 0;
      
      private var _bodyUtils:BodyUtils;
      
      private var _shield:b2Fixture;
      
      private var _actionZone:Rectangle;
      
      private var _builder:BlimpBuilder;
      
      private var _flyingConfig:FlyingConfig;
      
      private var _bonus:Actor;
      
      private var _blimpConfig:BlimpConfig;
      
      public function Blimp(param1:TerrainActor, param2:Rectangle, param3:BlimpBuilder, param4:BlimpConfig, param5:FlyingConfig, param6:BlimpStateMachine, param7:Actor)
      {
         this._builder = param3;
         this._flyingConfig = param5;
         this._blimpConfig = param4;
         var _loc8_:b2FilterData = new b2FilterData();
         _loc8_.categoryBits = CategoryBits.ENEMY;
         _loc8_.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO;
         super(param1.world,_loc8_);
         this.symbolID = "Blimp";
         this.terrain = param1;
         this._actionZone = param2;
         this._navigator = new BlimpNavigator(this);
         orientation = 1;
         this._bodyUtils = new BodyUtils();
         this._fsm = param6;
         this._fsm.setOwner(this);
         this._weapon = this._builder.getWeapon(this);
         _gadgets.push(this._weapon);
         centerOffset = new Point(0,0.3);
         this._bonus = param7;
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
      
      override public function step(param1:Number) : void
      {
         this._fsm.update();
         this._navigator.update();
         super.step(param1);
         this._bodyUtils.compensateGravity(_bodies[0],param1);
         this._aim();
      }
      
      override public function performAction(param1:Action) : void
      {
         switch(param1.id)
         {
            case Action.FLY:
               this.flyTo((param1 as Fly).targetLocation,(param1 as Fly).speed);
               break;
            case Aim.AIM:
               this.aim((param1 as Aim).target);
               break;
            case Action.SHOOT:
               this.shoot((param1 as Shoot).target);
               break;
            case Shield.SHIELD:
               this.setShield((param1 as Shield).shieldOn);
               break;
            default:
               super.performAction(param1);
         }
      }
      
      override public function getPose() : String
      {
         return (this._fsm.currentState as EnemyRobotState).pose;
      }
      
      public function fly(param1:Point) : void
      {
         applyImpulse(param1,position);
         this.stabilize();
      }
      
      private function flyTo(param1:Point, param2:Number) : void
      {
         this._navigator.speed = param2;
         this._navigator.targetLocation = param1;
      }
      
      private function stabilize() : void
      {
         var _loc1_:Number = _bodies[0].GetAngle();
         _bodies[0].ApplyTorque(-_loc1_ * this._flyingConfig.stabilizationTorque);
      }
      
      private function shoot(param1:Point) : void
      {
         this.aim(param1);
         if(Math.abs(this._weapon.angle - this._targetWeaponAngle) < 0.1 && Boolean(this._weapon))
         {
            this._weapon.activate(param1);
         }
      }
      
      private function aim(param1:Point) : void
      {
         var _loc2_:Point = param1.subtract(this._weapon.position.add(this.position));
         this._targetWeaponAngle = Math.atan2(_loc2_.y,_loc2_.x);
         this._targetWeaponAngle %= Math.PI * 2;
      }
      
      override protected function onAddedToWorld() : void
      {
         this._fsm.changeState(this._fsm.travellingState);
         super.onAddedToWorld();
      }
      
      override protected function createBodies(param1:b2FilterData) : void
      {
         var _loc2_:b2Body = this._builder.getBody(param1);
         this._shield = this._builder.getShieldFromBody(_loc2_);
         addBody(_loc2_);
      }
      
      private function setShield(param1:Boolean) : void
      {
         if(!this._shield)
         {
            return;
         }
         var _loc2_:b2FilterData = this._shield.GetFilterData();
         if(param1)
         {
            _loc2_.categoryBits = CategoryBits.ENEMY;
         }
         else
         {
            _loc2_.categoryBits = CategoryBits.ENEMY_AMMO;
         }
         this._shield.SetFilterData(_loc2_);
      }
      
      private function _aim() : void
      {
         var _loc1_:Number = this._targetWeaponAngle - this._weapon.angle;
         this._weapon.angle += _loc1_ / 10;
      }
      
      override protected function onCollision(param1:ContactNotification) : void
      {
         if(param1.actorB is CageActor)
         {
            orientation = -orientation;
            this._fsm.changeState(this._fsm.travellingState);
         }
         else if(param1.fixtureA != this._shield)
         {
            super.onCollision(param1);
         }
      }
      
      override protected function onExplosion() : void
      {
         if(_bodies.length < 1)
         {
            return;
         }
         var _loc1_:Number = _bodies[0].GetAngle() * 1;
         var _loc2_:Vector.<Actor> = this._builder.getDebris(this,_loc1_);
         var _loc3_:uint = _loc2_.length;
         var _loc4_:int = 0;
         while(_loc4_ < _loc3_)
         {
            _world.addActor(_loc2_[_loc4_]);
            _loc4_++;
         }
         var _loc5_:Explosion = new Explosion(_world,this.position.clone(),2,1,null);
         _loc5_.setLinearVelocity(this.linearVelocity.clone());
         _world.addActor(_loc5_);
         if(this._bonus)
         {
            this._bonus.setPosition(position.clone());
            _world.addActor(this._bonus);
         }
         super.onExplosion();
      }
      
      public function get target() : Actor
      {
         return this._target;
      }
      
      public function set target(param1:Actor) : void
      {
         this._target = param1;
      }
      
      public function get weaponAngle() : Number
      {
         return this._weapon.angle;
      }
      
      public function get navigator() : BlimpNavigator
      {
         return this._navigator;
      }
      
      public function get actionZone() : Rectangle
      {
         return this._actionZone;
      }
      
      public function set health(param1:Number) : void
      {
         _health = param1;
      }
      
      public function get blimpConfig() : BlimpConfig
      {
         return this._blimpConfig;
      }
      
      override public function setPosition(param1:Point) : void
      {
         super.setPosition(param1);
      }
   }
}

