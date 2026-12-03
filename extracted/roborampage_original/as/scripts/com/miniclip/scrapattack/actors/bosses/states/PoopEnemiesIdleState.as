package com.miniclip.scrapattack.actors.bosses.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.gameutils.statemachine.State;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   
   public class PoopEnemiesIdleState extends BossState
   {
      
      public function PoopEnemiesIdleState(param1:EnemyRobot)
      {
         super(param1,"Normal",1);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.countEnemiesInWorld() <= _owner.bossConfig.aggressiveness - 1 ? this.fsm.poopEnemiesAttackState : this.fsm.normalState;
      }
      
      private function countEnemiesInWorld() : uint
      {
         var _loc1_:uint = 0;
         var _loc2_:uint = 0;
         while(_loc2_ < _owner.world.actors.length)
         {
            if(_owner.world.actors[_loc2_] is EnemyRobot)
            {
               if(_owner.world.actors[_loc2_].active)
               {
                  _loc1_++;
               }
            }
            _loc2_++;
         }
         return _loc1_;
      }
   }
}

