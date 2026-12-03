package com.miniclip.scrapattack.actors.crazygun.states
{
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.crazygun.CrazyGun;
   import com.miniclip.scrapattack.actors.crazygun.CrazyGunStateMachine;
   import com.miniclip.scrapattack.fsm.EnemyRobotState;
   
   public class CrazyGunState extends EnemyRobotState
   {
      
      protected var _distanceToTarget:Number;
      
      protected var _orientedToTarget:Boolean;
      
      public function CrazyGunState(param1:EnemyRobot, param2:String = "", param3:Number = -1)
      {
         super(param1,param2,param3);
      }
      
      override public function update(param1:Number) : void
      {
         super.update(param1);
         if(!this._owner.target)
         {
            return;
         }
         this.updateTargetInfo();
         this.applyTargetRules();
      }
      
      protected function applyTargetRules() : void
      {
      }
      
      private function updateTargetInfo() : void
      {
         var _loc1_:Number = this._owner.target.position.x - this._owner.position.x;
         this._orientedToTarget = this._owner.orientation / _loc1_ > 0;
         this._distanceToTarget = Math.abs(_loc1_);
      }
      
      protected function get _owner() : CrazyGun
      {
         return _character as CrazyGun;
      }
      
      protected function get fsm() : CrazyGunStateMachine
      {
         return _fsm as CrazyGunStateMachine;
      }
   }
}

