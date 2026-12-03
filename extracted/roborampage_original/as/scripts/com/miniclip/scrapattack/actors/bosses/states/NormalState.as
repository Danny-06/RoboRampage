package com.miniclip.scrapattack.actors.bosses.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.bosses.BossWeapons;
   
   public class NormalState extends BossState
   {
      
      private var _weaponsBits:uint;
      
      public function NormalState(param1:EnemyRobot, param2:uint = 0)
      {
         this._weaponsBits = param2;
         super(param1,"Normal",5);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         var _loc2_:Vector.<BossState> = null;
         var _loc3_:uint = 0;
         super.enter(param1);
         nextState = this;
         if(this._weaponsBits > 0)
         {
            _loc2_ = new Vector.<BossState>();
            if(this._weaponsBits & BossWeapons.BAZOOKA)
            {
               _loc2_.push(this.fsm.bazookaDeployingState);
            }
            if(this._weaponsBits & BossWeapons.SAW)
            {
               _loc2_.push(this.fsm.sawDeployingState);
            }
            if(this._weaponsBits & BossWeapons.FLAME)
            {
               _loc2_.push(this.fsm.flameDeployingState);
            }
            if(this._weaponsBits & BossWeapons.GUNS)
            {
               _loc2_.push(this.fsm.gunDeployingState);
            }
            if(this._weaponsBits & BossWeapons.POOP_ENEMIES)
            {
               _loc2_.push(this.fsm.poopEnemiesIdleState);
            }
            _loc3_ = Math.floor(Math.random() * _loc2_.length);
            nextState = _loc2_[_loc3_];
         }
      }
   }
}

