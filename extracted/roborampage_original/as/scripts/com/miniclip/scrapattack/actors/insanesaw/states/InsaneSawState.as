package com.miniclip.scrapattack.actors.insanesaw.states
{
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.insanesaw.InsaneSaw;
   import com.miniclip.scrapattack.actors.insanesaw.InsaneSawStateMachine;
   import com.miniclip.scrapattack.fsm.EnemyRobotState;
   
   public class InsaneSawState extends EnemyRobotState
   {
      
      public function InsaneSawState(param1:EnemyRobot, param2:String = "", param3:Number = -1)
      {
         super(param1,param2,param3);
      }
      
      protected function get _owner() : InsaneSaw
      {
         return _character as InsaneSaw;
      }
      
      protected function get fsm() : InsaneSawStateMachine
      {
         return _fsm as InsaneSawStateMachine;
      }
   }
}

