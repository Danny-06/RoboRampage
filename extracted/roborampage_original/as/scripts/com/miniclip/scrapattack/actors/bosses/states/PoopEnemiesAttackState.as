package com.miniclip.scrapattack.actors.bosses.states
{
   import Box2D.Dynamics.b2FilterData;
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.crazygun.CrazyGun;
   import com.miniclip.scrapattack.actors.insanesaw.InsaneSaw;
   import flash.geom.Point;
   
   public class PoopEnemiesAttackState extends BossState
   {
      
      private var _hatchMaskBits:uint;
      
      public function PoopEnemiesAttackState(param1:EnemyRobot)
      {
         _character = param1;
         super(param1,"PoopEnemiesAttack",2);
         _navSpeed = 4;
         _navTargetID = NAV_ABOVE_TARGET;
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.poopEnemiesRetractingState;
         var _loc2_:b2FilterData = _owner.hatchFixture.GetFilterData();
         this._hatchMaskBits = _loc2_.maskBits;
         _loc2_.maskBits = 0;
         _owner.hatchFixture.SetFilterData(_loc2_);
      }
      
      override public function exit() : void
      {
         var _loc1_:b2FilterData = _owner.hatchFixture.GetFilterData();
         _loc1_.maskBits = this._hatchMaskBits;
         _owner.hatchFixture.SetFilterData(_loc1_);
         this.attack();
         super.exit();
      }
      
      private function attack() : void
      {
         if(Math.random() < 0.65)
         {
            this.addInsaneSaw();
         }
         else
         {
            this.addCrazyGun();
         }
      }
      
      private function addInsaneSaw() : void
      {
         var _loc1_:int = _owner.target.position.x <= _owner.position.x ? -1 : 1;
         var _loc2_:InsaneSaw = _owner.robotFactory.createInsaneSaw(_owner.terrain,_loc1_,5,null);
         _loc2_.target = _owner.target;
         _loc2_.setPosition(_owner.position.add(new Point(0,4)));
         _owner.world.addActor(_loc2_);
      }
      
      private function addCrazyGun() : void
      {
         var _loc1_:CrazyGun = _owner.robotFactory.createCrazyGun(_owner.terrain,_owner.cage,5,null);
         _loc1_.target = _owner.target;
         _loc1_.setPosition(_owner.position.add(new Point(0,4)));
         _owner.world.addActor(_loc1_);
      }
   }
}

