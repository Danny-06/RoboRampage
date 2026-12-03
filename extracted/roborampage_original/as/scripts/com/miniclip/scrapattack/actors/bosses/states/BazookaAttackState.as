package com.miniclip.scrapattack.actors.bosses.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.gadgets.Gun;
   import flash.geom.Point;
   import flash.geom.Rectangle;
   
   public class BazookaAttackState extends BossState
   {
      
      private var _gun:Gun;
      
      private var _gunLeft:Gun;
      
      private var _gunRight:Gun;
      
      private var _cageCenter:Number;
      
      private var _gunCyclePos:uint;
      
      private var _elapsed:Number = 0;
      
      private var _gunAutoRepetitionInterval:Number = 0.8;
      
      public function BazookaAttackState(param1:EnemyRobot)
      {
         var _loc2_:Array = null;
         _character = param1;
         _loc2_ = new Array();
         _loc2_[0] = 2;
         _loc2_[1] = 2;
         _loc2_[2] = 1.7;
         _loc2_[3] = 1.4;
         _loc2_[4] = 1.2;
         _loc2_[5] = 1;
         var _loc3_:Array = new Array();
         _loc3_[0] = 28;
         _loc3_[1] = 12;
         _loc3_[2] = 16;
         _loc3_[3] = 20;
         _loc3_[4] = 24;
         _loc3_[5] = 28;
         super(param1,"BazookaAttack",_loc3_[_owner.bossConfig.aggressiveness]);
         _navTargetID = NAV_ABOVE_TARGET;
         _navSpeed = 5 / 4;
         _navElevation = -14;
         this._gun = _owner.builder.getBazooka(_owner);
         this._gunLeft = _owner.builder.getBazooka(_owner);
         this._gunRight = _owner.builder.getBazooka(_owner);
         this._gunLeft.length = this._gun.length * 0.8;
         this._gunRight.length = this._gun.length * 0.8;
         this._gunAutoRepetitionInterval = _loc2_[_owner.bossConfig.aggressiveness];
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.bazookaRetractingState;
         var _loc2_:Rectangle = _owner.cage.rectangle;
         this._cageCenter = _loc2_.left + _loc2_.width * 0.5;
         this._gunCyclePos = 1;
      }
      
      override public function update(param1:Number) : void
      {
         super.update(param1);
         this._gun.step(param1);
         this._gunLeft.step(param1);
         this._gunRight.step(param1);
         this.attack();
         this._elapsed += param1;
      }
      
      private function attack() : void
      {
         var _loc1_:Number = NaN;
         var _loc2_:Number = NaN;
         var _loc3_:Point = null;
         var _loc4_:Point = null;
         var _loc5_:Number = NaN;
         var _loc6_:Number = NaN;
         var _loc7_:Number = NaN;
         var _loc8_:Point = null;
         if(_owner.target.position.y >= _owner.position.y + 3)
         {
            _loc1_ = _owner.target.position.x - _owner.position.x;
            _loc2_ = _owner.target.position.y - _owner.position.y - this._gun.position.y + _owner.target.centerOffset.y;
            _loc3_ = new Point(_loc1_,_loc2_);
            this._gun.angle = Math.atan2(_loc3_.y,_loc3_.x);
            if(this._elapsed > this._gunAutoRepetitionInterval)
            {
               this._elapsed = 0;
               _loc4_ = _owner.position.add(this._gun.position.add(_loc3_));
               _loc5_ = this._gun.angle - Math.PI / 2;
               _loc6_ = Math.sin(_loc5_);
               _loc7_ = Math.cos(_loc5_);
               _loc8_ = new Point(_loc7_,_loc6_);
               _loc8_.normalize(1.2);
               switch(this._gunCyclePos)
               {
                  case 0:
                     this._gunLeft.position = this._gun.position.add(_loc8_);
                     this._gunLeft.activate(_loc4_.add(_loc8_));
                     this._gunCyclePos = 1;
                     break;
                  case 1:
                     this._gun.activate(_loc4_);
                     this._gunCyclePos = 2;
                     break;
                  case 2:
                     this._gunRight.position = this._gun.position.subtract(_loc8_);
                     this._gunRight.activate(_loc4_.subtract(_loc8_));
                     this._gunCyclePos = 3;
                     break;
                  case 3:
                     this._gun.activate(_loc4_);
                     this._gunCyclePos = 0;
               }
            }
         }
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
      
      public function get gun() : Gun
      {
         return this._gun;
      }
   }
}

