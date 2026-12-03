package com.miniclip.scrapattack.actors
{
   import Box2D.Common.Math.b2Vec2;
   import Box2D.Dynamics.b2FilterData;
   import com.miniclip.box2dgame.World;
   import com.miniclip.scrapattack.configs.MotionConfig;
   
   public class LandRobot extends BaseRobot
   {
      
      private var _motionconfig:MotionConfig;
      
      private var _onGroundCacheFlag:Boolean;
      
      private var _onGround:Boolean;
      
      public function LandRobot(param1:World, param2:MotionConfig, param3:b2FilterData = null)
      {
         this._motionconfig = param2;
         super(param1,param3);
      }
      
      override protected function createBodies(param1:b2FilterData) : void
      {
         throw "You must implement this method in your subclass.";
      }
      
      protected function walk(param1:Number) : void
      {
         throw "You must implement this method in you subclass.";
      }
      
      protected function limitHorizontalSpeed(param1:Number) : void
      {
         var _loc3_:Number = NaN;
         if(_bodies.length < 1)
         {
            return;
         }
         var _loc2_:b2Vec2 = _bodies[0].GetLinearVelocity();
         if(Math.abs(_loc2_.x) > param1)
         {
            _loc3_ = _loc2_.x;
            if(_loc3_ > 0)
            {
               _loc3_ = param1;
            }
            else
            {
               _loc3_ = -param1;
            }
            _bodies[0].SetLinearVelocity(new b2Vec2(_loc3_,_loc2_.y));
         }
      }
      
      public function get motionConfig() : MotionConfig
      {
         return this._motionconfig;
      }
      
      public function get onGround() : Boolean
      {
         if(!this._onGroundCacheFlag)
         {
            this._onGround = this.isOnGround();
            this._onGroundCacheFlag = true;
         }
         return this._onGround;
      }
      
      protected function isOnGround() : Boolean
      {
         return false;
      }
      
      override public function step(param1:Number) : void
      {
         super.step(param1);
         this._onGroundCacheFlag = false;
      }
   }
}

