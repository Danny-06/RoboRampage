package com.miniclip.scrapattack.actors.blimps
{
   import flash.geom.Point;
   
   public class BlimpNavigator
   {
      
      private var _blimp:Blimp;
      
      public var targetLocation:Point;
      
      public var flyVector:Point;
      
      private var _cnt:int = 0;
      
      private var _frequency:Number;
      
      private var _speed:Number;
      
      private var _topSpeed:Number;
      
      public function BlimpNavigator(param1:Blimp, param2:Number = 1, param3:Number = 0.05, param4:Number = 2)
      {
         super();
         this._blimp = param1;
         this._frequency = param2;
         this._speed = param3;
         this._topSpeed = param4;
         this.flyVector = new Point();
      }
      
      public function update() : void
      {
         if(this._cnt == 0)
         {
            this.flyVector = this.calculateFlyVector();
         }
         this._blimp.fly(this.flyVector.clone());
         --this._cnt;
         if(this._cnt < 0)
         {
            this._cnt = this._frequency;
         }
      }
      
      private function calculateFlyVector() : Point
      {
         var _loc2_:Point = null;
         var _loc3_:Number = NaN;
         var _loc4_:Number = NaN;
         var _loc5_:Number = NaN;
         var _loc1_:Point = this.targetLocation.subtract(this._blimp.position);
         if(_loc1_.length > 0.01)
         {
            _loc2_ = this._blimp.linearVelocity;
            _loc3_ = this._topSpeed;
            _loc1_.x -= _loc2_.x * 3;
            _loc1_.y -= _loc2_.y * 3;
            _loc4_ = this._speed;
            _loc5_ = this._speed;
            _loc1_.x *= _loc4_;
            _loc1_.y *= _loc5_;
         }
         else
         {
            _loc1_.x = _loc1_.y = 0;
         }
         return _loc1_;
      }
      
      public function get speed() : Number
      {
         return this._speed;
      }
      
      public function set speed(param1:Number) : void
      {
         this._speed = param1;
      }
      
      public function get topSpeed() : Number
      {
         return this._topSpeed;
      }
      
      public function set topSpeed(param1:Number) : void
      {
         this._topSpeed = param1;
      }
   }
}

