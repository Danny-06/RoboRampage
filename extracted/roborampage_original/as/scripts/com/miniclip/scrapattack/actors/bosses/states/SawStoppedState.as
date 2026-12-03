package com.miniclip.scrapattack.actors.bosses.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import flash.geom.Point;
   
   public class SawStoppedState extends BossState
   {
      
      private var _fixedNavTarget:Point;
      
      public function SawStoppedState(param1:EnemyRobot)
      {
         super(param1,"SawIdle",0.2);
         _navSpeed = 8;
         _navTargetID = NAV_HOVER_TARGET;
         _navElevation = -15;
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.sawAttackState;
         this._fixedNavTarget = getNavigationTarget(_navTargetID);
      }
      
      override protected function navigate(param1:Number) : void
      {
         fly(this._fixedNavTarget,_navSpeed,param1);
      }
   }
}

