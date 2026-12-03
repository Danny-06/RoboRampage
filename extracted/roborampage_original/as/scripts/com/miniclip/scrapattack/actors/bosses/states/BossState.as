package com.miniclip.scrapattack.actors.bosses.states
{
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.bosses.BossActor;
   import com.miniclip.scrapattack.actors.bosses.BossStateMachine;
   import com.miniclip.scrapattack.fsm.EnemyRobotState;
   import flash.geom.Point;
   
   public class BossState extends EnemyRobotState
   {
      
      protected static const NAV_CENTER:String = "center";
      
      protected static const NAV_LEFT:String = "left";
      
      protected static const NAV_RIGHT:String = "right";
      
      protected static const NAV_HOVER_TARGET:String = "hover_target";
      
      protected static const NAV_CHARGE_TARGET:String = "charge_target";
      
      protected static const NAV_CHARGE_TARGET_MODERATE:String = "charge_target_moderate";
      
      protected static const NAV_ABOVE_TARGET:String = "above_target";
      
      protected var _navTargetID:String = "center";
      
      protected var _navElevation:Number = -12;
      
      protected var _navSpeed:Number = 1;
      
      public function BossState(param1:EnemyRobot, param2:String = "", param3:Number = -1)
      {
         super(param1,param2,param3);
      }
      
      override public function update(param1:Number) : void
      {
         super.update(param1);
         if(this._owner.target)
         {
            this.navigate(param1);
         }
      }
      
      protected function navigate(param1:Number) : void
      {
         this.fly(this.getNavigationTarget(this._navTargetID),this._navSpeed,param1);
      }
      
      protected function getNavigationTarget(param1:String) : Point
      {
         var _loc3_:Number = NaN;
         var _loc4_:Number = NaN;
         var _loc2_:Point = new Point();
         switch(param1)
         {
            case NAV_HOVER_TARGET:
               _loc2_.x = this._owner.target.position.x;
               _loc3_ = this._owner.target.position.y + this._navElevation;
               _loc4_ = this._owner.terrain.surface.highestElevation + this._owner.terrain.position.y + this._navElevation;
               _loc2_.y = Math.max(_loc3_,_loc4_);
               break;
            case NAV_CHARGE_TARGET:
               _loc2_.x = this._owner.target.position.x;
               _loc2_.y = this._owner.terrain.surface.highestElevation + this._owner.terrain.position.y + this._navElevation;
               if(this._owner.target.position.y > this._owner.position.y)
               {
                  _loc2_.y = this._owner.target.position.y;
               }
               break;
            case NAV_CHARGE_TARGET_MODERATE:
               _loc2_.x = this._owner.cage.rectangle.left + 0.5 * this._owner.cage.rectangle.width;
               _loc2_.y = this._owner.terrain.surface.highestElevation + this._owner.terrain.position.y + this._navElevation;
               if(this._owner.target.position.y > this._owner.position.y)
               {
                  _loc2_.y = this._owner.target.position.y - 10;
               }
               break;
            case NAV_CENTER:
               _loc2_.x = this._owner.cage.rectangle.left + 0.5 * this._owner.cage.rectangle.width;
               _loc3_ = this._owner.target.position.y + this._navElevation;
               _loc4_ = this._owner.terrain.surface.highestElevation + this._owner.terrain.position.y + this._navElevation;
               _loc2_.y = Math.max(_loc3_,_loc4_);
               break;
            case NAV_LEFT:
               _loc2_.x = this._owner.cage.rectangle.left - 2;
               _loc3_ = this._owner.target.position.y + this._navElevation;
               _loc4_ = this._owner.terrain.surface.highestElevation + this._owner.terrain.position.y + this._navElevation;
               _loc2_.y = Math.max(_loc3_,_loc4_);
               _loc2_.y = _loc3_;
               break;
            case NAV_RIGHT:
               _loc2_.x = this._owner.cage.rectangle.right + 2;
               _loc3_ = this._owner.target.position.y + this._navElevation;
               _loc4_ = this._owner.terrain.surface.highestElevation + this._owner.terrain.position.y + this._navElevation;
               _loc2_.y = Math.max(_loc3_,_loc4_);
               _loc2_.y = _loc3_;
               break;
            case NAV_ABOVE_TARGET:
               _loc2_.x = this._owner.cage.rectangle.left + 0.5 * this._owner.cage.rectangle.width;
               if(this._owner.position.y < this._owner.target.position.y)
               {
                  _loc2_.y = this._owner.target.position.y + this._navElevation;
               }
               else
               {
                  _loc2_.y = this.getNavigationTarget(NAV_HOVER_TARGET).y;
               }
         }
         return _loc2_;
      }
      
      protected function fly(param1:Point, param2:Number, param3:Number) : void
      {
         var _loc4_:Point = param1.subtract(this._owner.position);
         if(Math.abs(_loc4_.x) < 0.2)
         {
            _loc4_.x = 0;
         }
         if(Math.abs(_loc4_.y) < 0.2)
         {
            _loc4_.y = 0;
         }
         _loc4_.normalize(param2);
         this._owner.setLinearVelocity(_loc4_);
      }
      
      protected function get _owner() : BossActor
      {
         return _character as BossActor;
      }
      
      protected function get fsm() : BossStateMachine
      {
         return _fsm as BossStateMachine;
      }
      
      public function get navTargetID() : String
      {
         return this._navTargetID;
      }
   }
}

