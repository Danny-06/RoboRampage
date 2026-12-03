package com.miniclip.scrapattack.actors.dronebopper
{
   import Box2D.Dynamics.b2FilterData;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.scrapattack.actors.BaseRobot;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.Explosion;
   import com.miniclip.scrapattack.actors.dronebopper.states.DroneBopperState;
   import com.miniclip.scrapattack.configs.FlyingConfig;
   import com.miniclip.scrapattack.fsm.EnemyRobotState;
   import com.miniclip.terraingame.actors.TerrainActor;
   import flash.geom.Point;
   
   public class DroneBopperActor extends BaseRobot implements EnemyRobot
   {
      
      private var _builder:DroneBopperBuilder;
      
      private var _flyingConfig:FlyingConfig;
      
      private var _bonus:Actor;
      
      private var _cargo:Actor;
      
      private var _fsm:DroneBopperStateMachine;
      
      private var _target:Actor;
      
      public function DroneBopperActor(param1:TerrainActor, param2:DroneBopperBuilder, param3:FlyingConfig, param4:DroneBopperStateMachine, param5:Actor, param6:Actor)
      {
         this._builder = param2;
         this._flyingConfig = param3;
         super(param1.world,null);
         this.symbolID = "DroneBopper";
         this.terrain = param1;
         this._fsm = param4;
         this._fsm.setOwner(this);
         this._fsm.changeState(this._fsm.cargoState);
         this._bonus = param5;
         this._cargo = param6;
      }
      
      override public function step(param1:Number) : void
      {
         super.step(param1);
         setAngle((0 - angle) / 100);
         this._fsm.update(param1);
         if(this.target)
         {
            (this._fsm.currentState as DroneBopperState).navigate(param1);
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
      
      override public function getPose() : String
      {
         return (this._fsm.currentState as EnemyRobotState).pose;
      }
      
      override protected function createBodies(param1:b2FilterData) : void
      {
         addBody(this._builder.getBody(param1));
      }
      
      override protected function onExplosion() : void
      {
         var _loc1_:Explosion = new Explosion(_world,this.position.clone(),1,1,null);
         _world.addActor(_loc1_);
         var _loc2_:Vector.<Actor> = this._builder.getDebris(this);
         var _loc3_:uint = _loc2_.length;
         var _loc4_:int = 0;
         while(_loc4_ < _loc3_)
         {
            _world.addActor(_loc2_[_loc4_]);
            _loc4_++;
         }
         if(this._cargo)
         {
            this._cargo.setPosition(position.add(new Point(0,4)));
            this._cargo.setLinearVelocity(new Point(0,-1));
            _world.addActor(this._cargo);
            this._cargo.takeDamage(10000);
            this._cargo = null;
         }
         super.onExplosion();
      }
      
      public function get cargo() : Actor
      {
         return this._cargo;
      }
      
      public function set cargo(param1:Actor) : void
      {
         this._cargo = param1;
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
   }
}

