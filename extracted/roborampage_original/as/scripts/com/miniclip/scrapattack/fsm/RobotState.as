package com.miniclip.scrapattack.fsm
{
   import com.miniclip.gameutils.statemachine.Transition;
   import com.miniclip.scrapattack.actors.Robot;
   
   public class RobotState extends Transition
   {
      
      private var _pose:String;
      
      protected var _character:Robot;
      
      public function RobotState(param1:Robot, param2:String = "", param3:Number = -1)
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

