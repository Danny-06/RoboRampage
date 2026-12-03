package com.miniclip.scrapattack.particles.core
{
   import flash.display.BitmapData;
   import flash.display.DisplayObjectContainer;
   import flash.events.Event;
   import flash.events.EventDispatcher;
   import flash.geom.Point;
   import flash.geom.Rectangle;
   
   public class Emitter extends EventDispatcher
   {
      
      private static var ID_COUNT:int = 0;
      
      public static const INTERVAL_ONCE:int = -1;
      
      private var _id:int = ++ID_COUNT;
      
      private var _container:DisplayObjectContainer;
      
      private var _last:Number;
      
      private var _active:Boolean = true;
      
      protected var _interval:int = 80;
      
      protected var _particlesPerPulse:int = 1;
      
      protected var _velocity:Point = new Point(0,0);
      
      protected var _strength:Number = 1;
      
      protected var _spawnArea:Rectangle = new Rectangle(-2,-2,4,4);
      
      public var x:Number = 0;
      
      public var y:Number = 0;
      
      public function Emitter(param1:DisplayObjectContainer)
      {
         super();
         this._container = param1;
         this._last = new Date().getTime();
      }
      
      public function setInterval(param1:Number) : void
      {
         this._interval = param1;
      }
      
      public function setStrength(param1:Number) : void
      {
         this._strength = param1;
      }
      
      public function getStrength() : Number
      {
         return this._strength;
      }
      
      public function setVelocity(param1:Point) : void
      {
         this._velocity = param1;
      }
      
      public function setActive(param1:Boolean) : void
      {
         this._active = param1;
      }
      
      protected function getSpawnArea() : Rectangle
      {
         return this._spawnArea;
      }
      
      public function update() : void
      {
         var _loc2_:int = 0;
         var _loc3_:Number = NaN;
         if(!this._active)
         {
            return;
         }
         var _loc1_:Number = new Date().getTime();
         if(_loc1_ - this._last > this._interval)
         {
            _loc2_ = 0;
            while(_loc2_ < this._particlesPerPulse)
            {
               this.createParticle();
               _loc2_++;
            }
            _loc3_ = _loc1_ - this._last - this._interval;
            if(_loc3_ > this._interval)
            {
               _loc3_ = 0;
            }
            this._last = _loc1_ - _loc3_;
         }
         if(this._interval == INTERVAL_ONCE)
         {
            this._active = false;
            dispatchEvent(new Event(Event.COMPLETE));
         }
      }
      
      protected function createParticle() : void
      {
         var _loc1_:ParticleController = this.createController();
         if(_loc1_ == null)
         {
            return;
         }
         var _loc2_:ParticleModel = this.createModel();
         if(_loc2_ == null)
         {
            return;
         }
         var _loc3_:IParticle = this.createView();
         _loc1_.setModel(_loc2_);
         _loc1_.setDisplayObject(_loc3_);
         this._container.addChild(_loc3_.getDisplayObject());
         _loc3_.update(_loc2_);
      }
      
      protected function createController() : ParticleController
      {
         return new ParticleController();
      }
      
      protected function createModel() : ParticleModel
      {
         var _loc1_:ParticleModel = new ParticleModel();
         _loc1_.velocity.x = -2 + Math.random() * 4;
         _loc1_.velocity.y = -1 - Math.random() * 2;
         _loc1_.damping.x = 0.96;
         _loc1_.position.x = this.x + this._spawnArea.x + Math.random() * this._spawnArea.width;
         _loc1_.position.y = this.y + this._spawnArea.y + Math.random() * this._spawnArea.height;
         _loc1_.deltaAlpha = -0.02 - Math.random() * 0.01 * (1 - this._strength);
         _loc1_.deltaScale = 0.001 + Math.random() * 0.005 * this._strength;
         _loc1_.scale = 0.1 + Math.random() * 0.2;
         _loc1_.startLife = 40;
         return _loc1_;
      }
      
      protected function createView() : IParticle
      {
         var _loc1_:BitmapData = new BitmapData(2,2,true,4294901760);
         return new BitmapParticle(_loc1_);
      }
      
      public function get id() : int
      {
         return this._id;
      }
   }
}

