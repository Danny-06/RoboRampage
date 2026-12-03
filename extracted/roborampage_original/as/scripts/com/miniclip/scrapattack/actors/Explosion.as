package com.miniclip.scrapattack.actors
{
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2Fixture;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.actors.BallActor;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.types.Material;
   import com.miniclip.scrapattack.GlobalSettings;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import com.miniclip.scrapattack.utils.ExplosionRayCast;
   import com.miniclip.scrapattack.utils.ExplosionResult;
   import flash.geom.Point;
   
   public class Explosion extends BallActor
   {
      
      private var _elapsed:Number = 0;
      
      private var _lifeSpan:Number = 1.1;
      
      private var _radius:Number = 0;
      
      private var _velocity:Point = new Point(0,0);
      
      private var _explosionRayCast:ExplosionRayCast;
      
      private var _damagePoints:Number;
      
      private var _owner:Actor;
      
      public function Explosion(param1:World, param2:Point, param3:Number, param4:Number, param5:Actor)
      {
         this._owner = param5;
         this._radius = param3;
         this._damagePoints = param4;
         var _loc6_:Material = new Material(0,0,0);
         super(param1,param2,param3,_loc6_);
         var _loc7_:int = Math.round((param3 - 1) * 3);
         _loc7_ = int(_loc7_ - 1);
         if(_loc7_ < 0)
         {
            _loc7_ = 0;
         }
         if(_loc7_ > 3)
         {
            _loc7_ = 3;
         }
         if(_loc7_ < 0)
         {
            _loc7_ = 0;
         }
         if(_loc7_ > 3)
         {
            _loc7_ = 3;
         }
         symbolID = "Explosion" + "0" + _loc7_;
      }
      
      override protected function onAddedToWorld() : void
      {
         super.onAddedToWorld();
         this._explosionRayCast = new ExplosionRayCast(_world.world,position,this._radius);
      }
      
      override public function step(param1:Number) : void
      {
         var _loc2_:Vector.<ExplosionResult> = null;
         var _loc3_:b2Fixture = null;
         super.step(param1);
         if(this._elapsed == 0)
         {
            _loc2_ = this._explosionRayCast.explode();
            this.damageVictims(_loc2_);
            if(this._damagePoints > 40)
            {
               _world.requestSoundEffect(ScrapAttackAudio.EXPLOSION_LARGE);
            }
            else if(this._damagePoints > 20)
            {
               _world.requestSoundEffect(ScrapAttackAudio.EXPLOSION_MEDIUM);
            }
            else
            {
               _world.requestSoundEffect(ScrapAttackAudio.EXPLOSION_SMALL);
            }
            _loc3_ = _bodies[0].GetFixtureList() as b2Fixture;
            _bodies[0].DestroyFixture(_loc3_);
         }
         if(this._elapsed >= this._lifeSpan)
         {
            _world.destroyActor(this);
         }
         this._elapsed += param1;
      }
      
      private function damageVictims(param1:Vector.<ExplosionResult>) : void
      {
         var _loc5_:ExplosionResult = null;
         var _loc6_:b2Body = null;
         var _loc7_:Actor = null;
         var _loc2_:Vector.<Actor> = new Vector.<Actor>();
         var _loc3_:uint = param1.length;
         var _loc4_:int = 0;
         while(_loc4_ < _loc3_)
         {
            _loc5_ = param1[_loc4_];
            _loc6_ = _loc5_.body;
            _loc7_ = _loc6_.GetUserData() as Actor;
            if(_loc7_ != this._owner)
            {
               if(!(Boolean(this._owner) && Boolean(this._owner is EnemyRobot) && _loc7_ is EnemyRobot))
               {
                  if(!(_loc7_ is Projectile))
                  {
                     _loc5_.force.Multiply(GlobalSettings.explosionPushForce);
                     _loc6_.ApplyForce(_loc5_.force,_loc5_.location);
                     if(_loc2_.indexOf(_loc7_) < 0)
                     {
                        _loc7_.takeDamage(this._damagePoints);
                        _loc2_.push(_loc7_);
                     }
                  }
               }
            }
            _loc4_++;
         }
      }
      
      override protected function createBodies(param1:b2FilterData) : void
      {
         super.createBodies(param1);
         var _loc2_:b2Fixture = _bodies[0].GetFixtureList();
         _loc2_.SetSensor(true);
      }
      
      public function get damagePoints() : Number
      {
         return this._damagePoints;
      }
      
      public function set damagePoints(param1:Number) : void
      {
         this._damagePoints = param1;
      }
      
      public function get radius() : Number
      {
         return this._radius;
      }
      
      public function set velocity(param1:Point) : void
      {
         this._velocity = param1;
      }
      
      public function get velocity() : Point
      {
         return this._velocity;
      }
   }
}

