package com.miniclip.scrapattack.actors.bosses.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.gadgets.Gun;
   import flash.geom.Point;
   
   public class GunAttackState extends BossState
   {
      
      private var _gunLeft:Gun;
      
      private var _gunRight:Gun;
      
      public function GunAttackState(param1:EnemyRobot)
      {
         var _loc2_:Array = null;
         _character = param1;
         _loc2_ = new Array();
         _loc2_[0] = 5;
         _loc2_[1] = 25;
         _loc2_[2] = 21;
         _loc2_[3] = 17;
         _loc2_[4] = 13;
         _loc2_[5] = 10;
         var _loc3_:Array = new Array();
         _loc3_[0] = 10;
         _loc3_[1] = 6;
         _loc3_[2] = 7;
         _loc3_[3] = 8;
         _loc3_[4] = 9;
         _loc3_[5] = 10;
         super(param1,"GunAttack",10);
         this._gunLeft = _owner.builder.getGun(_owner,-1);
         this._gunRight = _owner.builder.getGun(_owner,1);
         this._gunLeft.reloadTime = _loc2_[_owner.bossConfig.aggressiveness];
         this._gunRight.reloadTime = _loc2_[_owner.bossConfig.aggressiveness];
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.gunRetractingState;
      }
      
      override public function update(param1:Number) : void
      {
         super.update(param1);
         var _loc2_:Number = elapsed / duration;
         _loc2_ = (1 + Math.cos(_loc2_ * Math.PI * 2)) * 0.5;
         _loc2_ *= 0.89 + _owner.bossConfig.aggressiveness / 100;
         this._gunLeft.angle = Math.PI * 1 - _loc2_ * Math.PI / 2;
         this._gunRight.angle = _loc2_ * Math.PI / 2;
         var _loc3_:Point = new Point(Math.cos(this._gunLeft.angle),Math.sin(this._gunLeft.angle));
         var _loc4_:Point = new Point(Math.cos(this._gunRight.angle),Math.sin(this._gunRight.angle));
         this._gunLeft.activate(_owner.position.add(this._gunLeft.position.add(_loc3_)));
         this._gunRight.activate(_owner.position.add(this._gunRight.position.add(_loc4_)));
         this._gunLeft.step(param1);
         this._gunRight.step(param1);
      }
      
      override protected function navigate(param1:Number) : void
      {
         switch(_navTargetID)
         {
            case NAV_LEFT:
               if(_owner.position.x < _owner.cage.rectangle.left + 1.5)
               {
                  _navTargetID = NAV_RIGHT;
               }
               break;
            case NAV_RIGHT:
               if(_owner.position.x > _owner.cage.rectangle.right - 1.5)
               {
                  _navTargetID = NAV_LEFT;
               }
               break;
            default:
               _navTargetID = NAV_LEFT;
         }
         super.navigate(param1);
      }
      
      public function get leftGun() : Gun
      {
         return this._gunLeft;
      }
      
      public function get rightGun() : Gun
      {
         return this._gunRight;
      }
   }
}

