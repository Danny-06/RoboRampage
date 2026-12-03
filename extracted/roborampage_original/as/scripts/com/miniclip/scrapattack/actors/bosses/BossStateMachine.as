package com.miniclip.scrapattack.actors.bosses
{
   import com.miniclip.scrapattack.actors.bosses.states.BazookaAttackState;
   import com.miniclip.scrapattack.actors.bosses.states.BazookaDeployingState;
   import com.miniclip.scrapattack.actors.bosses.states.BazookaIdleState;
   import com.miniclip.scrapattack.actors.bosses.states.BazookaRetractingState;
   import com.miniclip.scrapattack.actors.bosses.states.FlameAttackState;
   import com.miniclip.scrapattack.actors.bosses.states.FlameDeployingState;
   import com.miniclip.scrapattack.actors.bosses.states.FlameIdleState;
   import com.miniclip.scrapattack.actors.bosses.states.FlameRetractingState;
   import com.miniclip.scrapattack.actors.bosses.states.GunAttackState;
   import com.miniclip.scrapattack.actors.bosses.states.GunDeployingState;
   import com.miniclip.scrapattack.actors.bosses.states.GunIdleState;
   import com.miniclip.scrapattack.actors.bosses.states.GunRetractingState;
   import com.miniclip.scrapattack.actors.bosses.states.NormalState;
   import com.miniclip.scrapattack.actors.bosses.states.PoopEnemiesAttackState;
   import com.miniclip.scrapattack.actors.bosses.states.PoopEnemiesIdleState;
   import com.miniclip.scrapattack.actors.bosses.states.PoopEnemiesRetractingState;
   import com.miniclip.scrapattack.actors.bosses.states.SawAttackState;
   import com.miniclip.scrapattack.actors.bosses.states.SawDeployingState;
   import com.miniclip.scrapattack.actors.bosses.states.SawIdleState;
   import com.miniclip.scrapattack.actors.bosses.states.SawRetractingState;
   import com.miniclip.scrapattack.actors.bosses.states.SawStoppedState;
   import com.miniclip.scrapattack.fsm.EnemyStateMachine;
   
   public class BossStateMachine extends EnemyStateMachine
   {
      
      public var normalState:NormalState;
      
      public var sawDeployingState:SawDeployingState;
      
      public var sawRetractingState:SawRetractingState;
      
      public var sawIdleState:SawIdleState;
      
      public var sawStoppedState:SawStoppedState;
      
      public var sawAttackState:SawAttackState;
      
      public var gunDeployingState:GunDeployingState;
      
      public var gunRetractingState:GunRetractingState;
      
      public var gunIdleState:GunIdleState;
      
      public var gunAttackState:GunAttackState;
      
      public var flameDeployingState:FlameDeployingState;
      
      public var flameRetractingState:FlameRetractingState;
      
      public var flameIdleState:FlameIdleState;
      
      public var flameAttackState:FlameAttackState;
      
      public var bazookaDeployingState:BazookaDeployingState;
      
      public var bazookaRetractingState:BazookaRetractingState;
      
      public var bazookaIdleState:BazookaIdleState;
      
      public var bazookaAttackState:BazookaAttackState;
      
      public var poopEnemiesIdleState:PoopEnemiesIdleState;
      
      public var poopEnemiesAttackState:PoopEnemiesAttackState;
      
      public var poopEnemiesRetractingState:PoopEnemiesRetractingState;
      
      private var _weaponsBits:uint;
      
      public function BossStateMachine(param1:uint)
      {
         super();
         this._weaponsBits = param1;
      }
      
      override protected function init() : void
      {
         this.normalState = new NormalState(owner,this._weaponsBits);
         this.sawDeployingState = new SawDeployingState(owner);
         this.sawRetractingState = new SawRetractingState(owner);
         this.sawIdleState = new SawIdleState(owner);
         this.sawStoppedState = new SawStoppedState(owner);
         this.sawAttackState = new SawAttackState(owner);
         this.gunDeployingState = new GunDeployingState(owner);
         this.gunRetractingState = new GunRetractingState(owner);
         this.gunIdleState = new GunIdleState(owner);
         this.gunAttackState = new GunAttackState(owner);
         this.flameDeployingState = new FlameDeployingState(owner);
         this.flameRetractingState = new FlameRetractingState(owner);
         this.flameIdleState = new FlameIdleState(owner);
         this.flameAttackState = new FlameAttackState(owner);
         this.bazookaDeployingState = new BazookaDeployingState(owner);
         this.bazookaRetractingState = new BazookaRetractingState(owner);
         this.bazookaIdleState = new BazookaIdleState(owner);
         this.bazookaAttackState = new BazookaAttackState(owner);
         this.poopEnemiesIdleState = new PoopEnemiesIdleState(owner);
         this.poopEnemiesAttackState = new PoopEnemiesAttackState(owner);
         this.poopEnemiesRetractingState = new PoopEnemiesRetractingState(owner);
      }
   }
}

