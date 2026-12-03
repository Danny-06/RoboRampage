package com.miniclip.scrapattack.actors.insanesaw
{
   import com.miniclip.scrapattack.actors.insanesaw.states.Charging;
   import com.miniclip.scrapattack.actors.insanesaw.states.Defending;
   import com.miniclip.scrapattack.actors.insanesaw.states.Excited;
   import com.miniclip.scrapattack.actors.insanesaw.states.Following;
   import com.miniclip.scrapattack.actors.insanesaw.states.Turning;
   import com.miniclip.scrapattack.fsm.EnemyRobotState;
   import com.miniclip.scrapattack.fsm.EnemyStateMachine;
   
   public class InsaneSawStateMachine extends EnemyStateMachine
   {
      
      public var chargingState:EnemyRobotState;
      
      public var defendingState:EnemyRobotState;
      
      public var excitedState:EnemyRobotState;
      
      public var followingState:EnemyRobotState;
      
      public var turningState:Turning;
      
      public function InsaneSawStateMachine()
      {
         super();
      }
      
      override protected function init() : void
      {
         this.chargingState = new Charging(owner);
         this.defendingState = new Defending(owner);
         this.excitedState = new Excited(owner);
         this.followingState = new Following(owner);
         this.turningState = new Turning(owner,0);
      }
   }
}

