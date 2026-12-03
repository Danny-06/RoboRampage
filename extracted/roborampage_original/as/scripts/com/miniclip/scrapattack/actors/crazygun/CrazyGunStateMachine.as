package com.miniclip.scrapattack.actors.crazygun
{
   import com.miniclip.scrapattack.actors.crazygun.states.Attacking;
   import com.miniclip.scrapattack.actors.crazygun.states.Cackling;
   import com.miniclip.scrapattack.actors.crazygun.states.Cocking;
   import com.miniclip.scrapattack.actors.crazygun.states.Following;
   import com.miniclip.scrapattack.actors.crazygun.states.Throwing;
   import com.miniclip.scrapattack.actors.crazygun.states.Turning;
   import com.miniclip.scrapattack.fsm.EnemyStateMachine;
   
   public class CrazyGunStateMachine extends EnemyStateMachine
   {
      
      private var _owner:CrazyGun;
      
      public var followingState:Following;
      
      public var turningState:Turning;
      
      public var cockingState:Cocking;
      
      public var attackingState:Attacking;
      
      public var cacklingState:Cackling;
      
      public var throwingState:Throwing;
      
      public function CrazyGunStateMachine()
      {
         super();
      }
      
      override protected function init() : void
      {
         this.turningState = new Turning(owner,0);
         this.followingState = new Following(owner);
         this.cockingState = new Cocking(owner);
         this.attackingState = new Attacking(owner);
         this.cacklingState = new Cackling(owner);
         this.throwingState = new Throwing(owner);
      }
   }
}

