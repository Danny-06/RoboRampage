package com.miniclip.scrapattack.actors.bosses.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.bosses.BossWeapons;
   import flash.geom.Point;
   
   public class SawAttackState extends BossState
   {
      
      private var _fixedNavTarget:Point;
      
      public function SawAttackState(param1:EnemyRobot)
      {
         _character = param1;
         var _loc2_:Number = 1 + Math.ceil(_owner.bossConfig.aggressiveness / 2);
         _loc2_ = Math.min(3,_loc2_);
         super(param1,"SawAttack",_loc2_);
         _navSpeed = 8 / 2;
         _navTargetID = NAV_CHARGE_TARGET;
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.sawRetractingState;
         this._fixedNavTarget = getNavigationTarget(_navTargetID);
      }
      
      override protected function navigate(param1:Number) : void
      {
         fly(this._fixedNavTarget,_navSpeed,param1);
      }
      
      override public function exit() : void
      {
         _owner.retractWeapon(BossWeapons.SAW);
         super.exit();
      }
   }
}

