package com.miniclip.box2dgame.gadgets
{
   import com.miniclip.box2dgame.actors.CharacterActor;
   import com.miniclip.box2dgame.actors.Projectile;
   import flash.geom.Point;
   
   public class BaseWeapon implements Weapon
   {
      
      private var _ammunition:Number = -1;
      
      private var _ammunitionSpeed:Number = 16;
      
      protected var _reloadTime:Number = 5;
      
      protected var _actionTime:Number = 1;
      
      protected var _cnt:int = 0;
      
      private var _position:Point = new Point(0,0);
      
      protected var _ready:Boolean = true;
      
      protected var _inUse:Boolean = false;
      
      private var _length:Number = 0.6;
      
      private var _automaticRepetition:Boolean = false;
      
      protected var _pushed:Boolean;
      
      protected var _owner:CharacterActor;
      
      protected var _target:Point;
      
      protected var _shooting:Boolean;
      
      public function BaseWeapon(param1:CharacterActor)
      {
         super();
         this._owner = param1;
      }
      
      final public function step(param1:Number) : void
      {
         if(this._pushed)
         {
            if(this._ready)
            {
               this._cnt = 0;
            }
            if(this._cnt == 0)
            {
               this.perform();
               this._ready = false;
               this._inUse = true;
            }
         }
         if(this._cnt >= this._reloadTime && (this._automaticRepetition || !this._pushed))
         {
            this._ready = true;
         }
         if(this._cnt >= this._actionTime)
         {
            this._inUse = false;
         }
         ++this._cnt;
         this._pushed = false;
         this.onStep();
      }
      
      protected function onStep() : void
      {
      }
      
      final public function activate(param1:Point) : Boolean
      {
         if(!this._shooting)
         {
            this._shooting = true;
            this.startShooting();
         }
         this._pushed = true;
         this._target = param1;
         return this._ready;
      }
      
      public function switchToThisWeapon() : void
      {
      }
      
      public function switchToAnotherWeapon() : void
      {
         this.stopShooting();
      }
      
      public function startShooting() : void
      {
      }
      
      public function stopShooting() : void
      {
         this._shooting = false;
      }
      
      protected function perform() : Boolean
      {
         return false;
      }
      
      protected function getNewProjectile() : Projectile
      {
         return new Projectile(this._owner.world);
      }
      
      public function get ammunition() : Number
      {
         return this._ammunition;
      }
      
      public function set ammunition(param1:Number) : void
      {
         this._ammunition = param1;
      }
      
      public function get ammunitionSpeed() : Number
      {
         return this._ammunitionSpeed;
      }
      
      public function set ammunitionSpeed(param1:Number) : void
      {
         this._ammunitionSpeed = param1;
      }
      
      public function get reloadTime() : Number
      {
         return this._reloadTime;
      }
      
      public function set reloadTime(param1:Number) : void
      {
         this._reloadTime = param1;
      }
      
      public function get position() : Point
      {
         return this._position;
      }
      
      public function set position(param1:Point) : void
      {
         this._position = param1;
      }
      
      public function get ready() : Boolean
      {
         return this._ready;
      }
      
      public function get automaticRepetition() : Boolean
      {
         return this._automaticRepetition;
      }
      
      public function set automaticRepetition(param1:Boolean) : void
      {
         this._automaticRepetition = param1;
      }
      
      public function get length() : Number
      {
         return this._length;
      }
      
      public function set length(param1:Number) : void
      {
         this._length = param1;
      }
      
      public function get inUse() : Boolean
      {
         return this._inUse;
      }
      
      public function set target(param1:Point) : void
      {
         this._target = param1;
      }
      
      public function get isShooting() : Boolean
      {
         return this._shooting;
      }
   }
}

