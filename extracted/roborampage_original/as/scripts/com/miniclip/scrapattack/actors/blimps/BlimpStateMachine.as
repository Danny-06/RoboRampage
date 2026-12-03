package com.miniclip.scrapattack.actors.blimps
{
   import com.miniclip.scrapattack.actors.blimps.states.Attack;
   import com.miniclip.scrapattack.actors.blimps.states.Bombing;
   import com.miniclip.scrapattack.actors.blimps.states.DeployingGun;
   import com.miniclip.scrapattack.actors.blimps.states.PostBombing;
   import com.miniclip.scrapattack.actors.blimps.states.PreBombing;
   import com.miniclip.scrapattack.actors.blimps.states.RetractingGun;
   import com.miniclip.scrapattack.actors.blimps.states.Travelling;
   import com.miniclip.scrapattack.fsm.EnemyStateMachine;
   
   public class BlimpStateMachine extends EnemyStateMachine
   {
      
      private var _owner:Blimp;
      
      public var attackState:Attack;
      
      public var bombingState:Bombing;
      
      public var deployingState:DeployingGun;
      
      public var postBombingState:PostBombing;
      
      public var preBombingState:PreBombing;
      
      public var retractingState:RetractingGun;
      
      public var travellingState:Travelling;
      
      public function BlimpStateMachine()
      {
         super();
      }
      
      override protected function init() : void
      {
         this.attackState = new Attack(owner);
         this.bombingState = new Bombing(owner);
         this.deployingState = new DeployingGun(owner);
         this.postBombingState = new PostBombing(owner);
         this.preBombingState = new PreBombing(owner);
         this.retractingState = new RetractingGun(owner);
         this.travellingState = new Travelling(owner);
      }
   }
}

