package com.miniclip.scrapattack.actors.bosses.states
{
   import Box2D.Dynamics.b2Fixture;
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.bosses.BossWeapons;
   
   public class SawIdleState extends BossState
   {
      
      public function SawIdleState(param1:EnemyRobot)
      {
         super(param1,"SawIdle",3);
         _navSpeed = 5 / 3;
         _navTargetID = NAV_HOVER_TARGET;
         _navElevation = -15;
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.sawStoppedState;
         var _loc2_:b2Fixture = _owner.deployWeapon(BossWeapons.SAW);
      }
   }
}

