package com.miniclip.scrapattack.actors.bosses.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.bosses.BossFlamethrower;
   import com.miniclip.scrapattack.gadgets.Gun;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import flash.geom.Point;
   
   public class FlameAttackState extends BossState
   {
      
      private var _gunLeft:BossFlamethrower;
      
      private var _gunRight:BossFlamethrower;
      
      private var _elapsed:Number;
      
      private var _sound:String;
      
      private var _attackDuration:Number = 10;
      
      public function FlameAttackState(param1:EnemyRobot)
      {
         _character = param1;
         super(param1,"FlameAttack",this._attackDuration);
         this._gunLeft = _owner.builder.getFlamethrower(_owner);
         this._gunRight = _owner.builder.getFlamethrower(_owner);
         this._sound = ScrapAttackAudio.FLAMETHROWER_01;
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         _navTargetID = NAV_CHARGE_TARGET_MODERATE;
         this._gunRight.angle = this._gunLeft.angle = Math.PI / 2;
         super.enter(param1);
         nextState = this.fsm.flameRetractingState;
         this._elapsed = 0;
         _owner.world.requestSoundEffect(this._sound);
      }
      
      override public function exit() : void
      {
         _owner.world.requestSoundEffectStop(this._sound);
      }
      
      override public function update(param1:Number) : void
      {
         var _loc2_:Number = NaN;
         var _loc3_:Number = NaN;
         var _loc4_:Number = NaN;
         var _loc5_:Point = null;
         var _loc6_:Point = null;
         var _loc7_:Number = NaN;
         var _loc8_:Number = NaN;
         super.update(param1);
         if(_owner.target != null)
         {
            this._gunLeft.target = _owner.target.position.clone();
            this._gunRight.target = _owner.target.position.clone();
            if(this._elapsed <= this._attackDuration * 0.1)
            {
               _navTargetID = NAV_CHARGE_TARGET_MODERATE;
               _loc2_ = 0;
            }
            else if(this._elapsed <= this._attackDuration * 0.45)
            {
               _navTargetID = NAV_CHARGE_TARGET_MODERATE;
               _loc2_ = _loc8_ = (this._elapsed - this._attackDuration * 0.1) / (this._attackDuration * 0.35);
            }
            else if(this._elapsed <= this._attackDuration * 0.55)
            {
               _navTargetID = NAV_CHARGE_TARGET_MODERATE;
               _loc2_ = 1;
            }
            else if(this._elapsed <= this._attackDuration * 0.9)
            {
               _navTargetID = NAV_ABOVE_TARGET;
               _loc8_ = (this._elapsed - this._attackDuration * 0.55) / (this._attackDuration * 0.35);
               _loc2_ = 1 - _loc8_;
            }
            else
            {
               _navTargetID = NAV_ABOVE_TARGET;
               _loc2_ = 0;
            }
            _loc3_ = Math.sin(_loc2_) * 10;
            _loc4_ = Math.abs(Math.cos(_loc2_)) * 10 - 4;
            _loc5_ = new Point(-_loc3_,_loc4_);
            _loc6_ = new Point(_loc3_,_loc4_);
            _loc7_ = Math.atan2(_loc5_.y,_loc5_.x);
            this._gunLeft.angle = _loc7_ - 0.05;
            this._gunRight.angle = Math.atan2(_loc6_.y,_loc6_.x);
            this._gunLeft.activate(_owner.position.add(this._gunLeft.position.add(_loc5_.add(new Point(-0.5,-0.5)))));
            this._gunRight.activate(_owner.position.add(this._gunRight.position.add(_loc6_)));
            this._gunLeft.step(param1);
            this._gunRight.step(param1);
         }
         this._elapsed += param1;
      }
      
      public function get gunLeft() : Gun
      {
         return this._gunLeft;
      }
      
      public function get gunRight() : Gun
      {
         return this._gunRight;
      }
   }
}

