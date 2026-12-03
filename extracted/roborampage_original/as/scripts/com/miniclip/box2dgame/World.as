package com.miniclip.box2dgame
{
   import Box2D.Common.Math.b2Vec2;
   import Box2D.Dynamics.b2World;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.actors.BaseActor;
   import com.miniclip.box2dgame.events.GameEvent;
   import com.miniclip.box2dgame.events.GameMessage;
   import com.miniclip.box2dgame.events.SoundMessage;
   import flash.events.Event;
   import flash.events.EventDispatcher;
   
   public class World extends EventDispatcher
   {
      
      private var _world:b2World;
      
      private var _actors:Vector.<Actor>;
      
      private var _addQueue:Vector.<Actor>;
      
      private var _removeQueue:Vector.<Actor>;
      
      private var _destroyQueue:Vector.<Actor>;
      
      private var _damageQueue:Array;
      
      private var _contactListener:WorldContactListener;
      
      private var _terminalSpeed:Number;
      
      private var _stepDetails:WorldStepDetails;
      
      public function World(param1:b2World = null, param2:WorldContactListener = null, param3:WorldStepDetails = null)
      {
         super();
         if(!param1)
         {
            param1 = new b2World(new b2Vec2(0,10),true);
         }
         if(!param3)
         {
            param3 = new WorldStepDetails();
         }
         if(!param2)
         {
            param2 = new WorldContactListener();
         }
         this._stepDetails = param3;
         this._actors = new Vector.<Actor>();
         this._addQueue = new Vector.<Actor>();
         this._removeQueue = new Vector.<Actor>();
         this._destroyQueue = new Vector.<Actor>();
         this._damageQueue = new Array();
         this._world = param1;
         this._contactListener = param2;
         this._world.SetContactListener(this._contactListener);
      }
      
      public function destroy() : void
      {
         var _loc3_:Actor = null;
         var _loc1_:uint = this._actors.length;
         var _loc2_:int = 0;
         while(_loc2_ < _loc1_)
         {
            _loc3_ = this._actors[_loc2_];
            this._destroyActor(_loc3_);
            _loc2_++;
         }
         this._actors = null;
         this._world = null;
      }
      
      public function step() : void
      {
         this.stepActors();
         if(this._world)
         {
            this.processQueues();
         }
         if(this._world)
         {
            this._world.Step(this._stepDetails.dt,this._stepDetails.velocityIterations,this._stepDetails.positionIterations);
            this._world.ClearForces();
            this._contactListener.step();
            this.processDamageQueue();
         }
      }
      
      public function addActor(param1:Actor) : Actor
      {
         if(this._addQueue.indexOf(param1) == -1)
         {
            this._addQueue.push(param1);
         }
         return param1;
      }
      
      public function removeActor(param1:Actor) : Actor
      {
         param1.active = false;
         if(this._removeQueue.indexOf(param1) == -1)
         {
            this._removeQueue.push(param1);
         }
         return param1;
      }
      
      public function destroyActor(param1:Actor) : void
      {
         this.removeActor(param1);
         if(this._destroyQueue.indexOf(param1) == -1)
         {
            this._destroyQueue.push(param1);
         }
      }
      
      public function damageActor(param1:Actor, param2:Number) : void
      {
         this._damageQueue.push({
            "actor":param1,
            "damage":param2
         });
      }
      
      public function giveAward(param1:uint) : void
      {
         dispatchEvent(new GameEvent(GameEvent.AWARD_REQUEST,param1));
      }
      
      private function traceQueues() : void
      {
         var _loc1_:uint = 0;
         while(_loc1_ < this._actors.length)
         {
            _loc1_++;
         }
         _loc1_ = 0;
         while(_loc1_ < this._addQueue.length)
         {
            _loc1_++;
         }
         _loc1_ = 0;
         while(_loc1_ < this._removeQueue.length)
         {
            _loc1_++;
         }
         _loc1_ = 0;
         while(_loc1_ < this._destroyQueue.length)
         {
            _loc1_++;
         }
      }
      
      public function requestSoundEffect(param1:String) : void
      {
         this.requestMessage(new SoundMessage(SoundMessage.SOUND,0,param1));
      }
      
      public function requestSoundEffectStop(param1:String) : void
      {
         this.requestMessage(new SoundMessage(SoundMessage.SOUND_STOP,0,param1));
      }
      
      public function requestMessage(param1:GameMessage) : void
      {
         dispatchEvent(param1);
      }
      
      private function stepActors() : void
      {
         var _loc3_:Actor = null;
         var _loc1_:uint = this._actors.length;
         var _loc2_:int = 0;
         while(_loc2_ < _loc1_)
         {
            _loc3_ = this._actors[_loc2_];
            if(_loc3_)
            {
               if(_loc3_.active)
               {
                  _loc3_.step(this._stepDetails.dt);
               }
            }
            _loc2_++;
         }
      }
      
      private function processQueues() : void
      {
         this.processRemoveQueue();
         this.processDestroyQueue();
         this.processAddQueue();
      }
      
      private function processDamageQueue() : void
      {
         var _loc3_:Actor = null;
         var _loc4_:Number = NaN;
         var _loc1_:uint = this._damageQueue.length;
         var _loc2_:int = 0;
         while(_loc2_ < _loc1_)
         {
            _loc3_ = this._damageQueue[_loc2_].actor;
            _loc4_ = Number(this._damageQueue[_loc2_].damage);
            _loc3_.takeDamage(_loc4_);
            _loc2_++;
         }
         this._damageQueue = [];
      }
      
      private function processDestroyQueue() : void
      {
         var _loc3_:Actor = null;
         var _loc1_:uint = this._destroyQueue.length;
         var _loc2_:int = 0;
         while(_loc2_ < _loc1_)
         {
            _loc3_ = this._destroyQueue[_loc2_];
            this._destroyActor(_loc3_);
            _loc2_++;
         }
         this._destroyQueue = new Vector.<Actor>();
      }
      
      private function processRemoveQueue() : void
      {
         var _loc3_:Actor = null;
         var _loc1_:uint = this._removeQueue.length;
         var _loc2_:int = 0;
         while(_loc2_ < _loc1_)
         {
            _loc3_ = this._removeQueue[_loc2_];
            this._removeActor(_loc3_);
            dispatchEvent(new GameEvent(Event.REMOVED,_loc3_));
            _loc2_++;
         }
         this._removeQueue = new Vector.<Actor>();
      }
      
      private function processAddQueue() : void
      {
         var _loc1_:Actor = this._addQueue.shift();
         if(_loc1_)
         {
            this._addActor(_loc1_);
            dispatchEvent(new GameEvent(Event.ADDED,_loc1_));
         }
      }
      
      private function _destroyActor(param1:Actor) : Actor
      {
         if(param1 is BaseActor)
         {
            (param1 as BaseActor).boxgame::destroy();
         }
         return param1;
      }
      
      private function _removeActor(param1:Actor) : Actor
      {
         var _loc2_:int = -1;
         if(this._actors)
         {
            _loc2_ = this._actors.indexOf(param1);
         }
         if(param1 is BaseActor)
         {
            (param1 as BaseActor).boxgame::removeFromWorld();
         }
         if(_loc2_ == -1)
         {
            _loc2_ = this._addQueue.indexOf(param1);
            if(_loc2_ == -1)
            {
               return null;
            }
            this._addQueue.splice(_loc2_,1);
            return param1;
         }
         this._actors.splice(_loc2_,1);
         return param1;
      }
      
      private function _addActor(param1:Actor) : Actor
      {
         if(this._actors == null)
         {
            return param1;
         }
         this._actors.push(param1);
         if(param1 is BaseActor)
         {
            (param1 as BaseActor).boxgame::addToWorld();
         }
         return param1;
      }
      
      public function get world() : b2World
      {
         return this._world;
      }
      
      public function get actors() : Vector.<Actor>
      {
         return this._actors;
      }
   }
}

