package com.miniclip.scrapattack.actors.insanesaw.states
{
   import com.miniclip.box2dgame.actions.Walk;
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actions.Shield;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.insanesaw.actions.SpinSaw;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   
   public class Excited extends InsaneSawState
   {
      
      public function Excited(param1:EnemyRobot)
      {
         super(param1,"excited",48);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.chargingState;
         _character.performAction(new Walk(0));
         _character.performAction(new Shield(false));
         _character.performAction(new SpinSaw(false));
         _character.world.requestSoundEffect(ScrapAttackAudio.INSANE_SAW_CACKLE);
      }
   }
}

