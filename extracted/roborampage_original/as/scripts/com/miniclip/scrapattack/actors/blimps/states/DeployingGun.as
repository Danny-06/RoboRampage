package com.miniclip.scrapattack.actors.blimps.states
{
   import com.miniclip.gameutils.statemachine.FiniteStateMachine;
   import com.miniclip.scrapattack.actions.Aim;
   import com.miniclip.scrapattack.actions.Shield;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import flash.geom.Point;
   
   public class DeployingGun extends BlimpState
   {
      
      public function DeployingGun(param1:EnemyRobot)
      {
         super(param1,"deploying_gun",72);
      }
      
      override public function enter(param1:FiniteStateMachine) : void
      {
         super.enter(param1);
         nextState = this.fsm.attackState;
         _owner.performAction(new Aim(_owner.position.add(new Point(10 * _owner.orientation,2))));
         _owner.performAction(new Shield(false));
         _character.world.requestSoundEffect(ScrapAttackAudio.BLIMP_REVEALING_WEAPON);
      }
   }
}

