package com.miniclip.scrapattack.actors.blimps.states
{
   import Box2D.Dynamics.b2FilterData;
   import com.miniclip.box2dgame.actions.Fly;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actions.Shield;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.Explosion;
   import com.miniclip.scrapattack.gadgets.Granade;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import com.miniclip.scrapattack.utils.CategoryBits;
   import com.miniclip.scrapattack.utils.Materials;
   import flash.geom.Point;
   
   public class Bombing extends BlimpState
   {
      
      private var _ammo:int;
      
      public function Bombing(param1:EnemyRobot)
      {
         super(param1,"bombing");
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         this._ammo = 2 * int(_owner.blimpConfig.aggressiveness);
         var _loc2_:Number = _owner.position.x + _owner.orientation * 20;
         var _loc3_:Number = _owner.target.position.y - 3;
         _loc3_ = Math.min(_loc3_,_owner.terrain.surface.highestElevation + _owner.terrain.position.y - 5);
         _owner.performAction(new Fly(new Point(_loc2_,_loc3_),1));
         _owner.performAction(new Shield(false));
         _character.world.requestSoundEffect(ScrapAttackAudio.BLIMP_DIVING);
      }
      
      override public function update(param1:Number) : void
      {
         super.update(param1);
         var _loc2_:Point = _owner.navigator.targetLocation;
         if(_loc2_.subtract(_owner.position).length < 1)
         {
            _fsm.changeState(fsm.travellingState);
         }
         if(this._ammo > 0)
         {
            this.resolveAttackMultiple();
         }
         else
         {
            _fsm.changeState(fsm.postBombingState);
         }
      }
      
      private function resolveAttackSingle() : void
      {
         var _loc1_:Number = NaN;
         var _loc2_:Number = NaN;
         var _loc3_:Number = NaN;
         if(Boolean(this._ammo) && Math.abs(_owner.linearVelocity.x) > 3)
         {
            _loc1_ = _owner.target.position.x - _owner.position.x;
            _loc2_ = _loc1_ / _owner.orientation;
            if(_loc2_ > 0)
            {
               _loc3_ = _owner.target.position.y - _owner.position.y;
               if(Math.abs(_loc1_) < Math.abs(_owner.linearVelocity.x * _loc3_ * 0.15))
               {
                  this.dropBomb(_owner.linearVelocity.clone());
               }
            }
         }
      }
      
      private function resolveAttackMultiple() : void
      {
         if((elapsed + 40) % 50 == 0)
         {
            this.dropBomb(_owner.linearVelocity.clone());
         }
      }
      
      private function dropBomb(param1:Point) : void
      {
         --this._ammo;
         var _loc2_:b2FilterData = new b2FilterData();
         _loc2_.categoryBits = CategoryBits.ENEMY_AMMO;
         _loc2_.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO;
         var _loc3_:Explosion = new Explosion(_owner.world,_owner.position,3,600,_owner);
         var _loc4_:Projectile = new Granade(_owner.world,null,null,Materials.GRANADE,_loc2_,_loc3_);
         _loc4_.symbolID = "crazygun.Granade";
         _loc4_.setPosition(_owner.position.add(new Point(0,1)));
         _loc4_.setLinearVelocity(param1);
         _owner.world.addActor(_loc4_);
      }
   }
}

