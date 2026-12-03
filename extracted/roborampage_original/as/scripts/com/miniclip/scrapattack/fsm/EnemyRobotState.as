package com.miniclip.scrapattack.fsm
{
   import com.miniclip.gameutils.statemachine.Transition;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   
   public class EnemyRobotState extends Transition
   {
      
      private var _pose:String;
      
      protected var _character:EnemyRobot;
      
      public function EnemyRobotState(param1:EnemyRobot, param2:String = "", param3:Number = -1)
      {
         this._character = param1;
         this._pose = param2;
         super(param3);
      }
      
      public function takeDamage(param1:Number) : Number
      {
         return param1;
      }
      
      public function get pose() : String
      {
         return this._pose;
      }
   }
}

