package com.miniclip.scrapattack.gadgets
{
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.BaseActor;
   import flash.geom.Point;
   
   public class BazookaAimCursor extends BaseActor
   {
      
      private var _target:Point;
      
      private var _reloadTimePercent:uint = 100;
      
      private var _currentRocket:RocketFollowingMouse;
      
      public function BazookaAimCursor(param1:World)
      {
         super(param1,null);
         symbolID = "BazookaAim";
         _kinematicsIsCached = true;
      }
      
      override public function step(param1:Number) : void
      {
         _kinematicsIsCached = true;
      }
      
      public function get target() : Point
      {
         return this._target;
      }
      
      public function set target(param1:Point) : void
      {
         this._target = param1;
         _kinematics.position = this._target;
      }
      
      public function get currentRocket() : RocketFollowingMouse
      {
         return this._currentRocket;
      }
      
      public function set currentRocket(param1:RocketFollowingMouse) : void
      {
         this._currentRocket = param1;
      }
      
      public function get reloadTimePercent() : uint
      {
         return this._reloadTimePercent;
      }
      
      public function set reloadTimePercent(param1:uint) : void
      {
         this._reloadTimePercent = param1;
      }
   }
}

