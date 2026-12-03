package com.miniclip.scrapattack.actors.robome.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.LandRobot;
   import com.miniclip.scrapattack.actors.Robot;
   import com.miniclip.scrapattack.actors.robome.RoboMeStateMachine;
   import com.miniclip.scrapattack.fsm.RobotState;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   
   public class Running extends RobotState
   {
      
      private var _offGroundElapsed:Number = 0;
      
      public function Running(param1:Robot)
      {
         super(param1,"running");
      }
      
      override public function update(param1:Number) : void
      {
         super.update(param1);
         if(!(_character as LandRobot).onGround)
         {
            this._offGroundElapsed += param1;
            if(this._offGroundElapsed > 8)
            {
               (_fsm as RoboMeStateMachine).changeToJumping();
            }
         }
         else
         {
            this._offGroundElapsed = 0;
         }
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         _character.world.requestSoundEffect(ScrapAttackAudio.ROBO_ME_FOOTSTEPS);
      }
      
      override public function exit() : void
      {
         super.exit();
         _character.world.requestSoundEffectStop(ScrapAttackAudio.ROBO_ME_FOOTSTEPS);
      }
   }
}

