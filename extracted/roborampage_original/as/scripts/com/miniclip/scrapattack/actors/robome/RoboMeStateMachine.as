package com.miniclip.scrapattack.actors.robome
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actors.robome.states.Ducking;
   import com.miniclip.scrapattack.actors.robome.states.Jumping;
   import com.miniclip.scrapattack.actors.robome.states.Running;
   import com.miniclip.scrapattack.actors.robome.states.Standing;
   import com.miniclip.scrapattack.fsm.RobotState;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   
   public class RoboMeStateMachine extends FiniteStateMachine
   {
      
      private var _owner:RoboMe;
      
      private var _jumpingState:RobotState;
      
      private var _runningState:RobotState;
      
      private var _duckingState:RobotState;
      
      private var _standingState:RobotState;
      
      private var _landedOnce:Boolean = false;
      
      public function RoboMeStateMachine()
      {
         super();
      }
      
      public function setOwner(param1:RoboMe) : void
      {
         this._owner = param1;
         this._jumpingState = new Jumping(param1);
         this._runningState = new Running(param1);
         this._duckingState = new Ducking(param1);
         this._standingState = new Standing(param1);
      }
      
      public function changeToRunning() : void
      {
         if(!this._landedOnce)
         {
            this._landedOnce = true;
            this._owner.world.requestSoundEffect(ScrapAttackAudio.EXPLOSION_MEDIUM);
         }
         this.changeState(this._runningState);
      }
      
      public function changeToJumping() : void
      {
         this.changeState(this._jumpingState);
      }
      
      public function changeToStanding() : void
      {
         this.changeState(this._standingState);
      }
      
      public function changeToDucking() : void
      {
         if(_currentState != this._duckingState)
         {
            this.changeState(this._duckingState);
         }
      }
   }
}

