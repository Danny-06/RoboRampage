package com.miniclip.scrapattack.awards
{
   import com.miniclip.MiniclipGameManager;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.events.GameEvent;
   import com.miniclip.events.AwardsEvent;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import flash.utils.Dictionary;
   
   public class AwardsManager
   {
      
      public static const AWARD_BAZOOKA_ON_MAX:uint = 527;
      
      public static const AWARD_BIG_WRECKAGE:uint = 528;
      
      public static const AWARD_BULLET_DODGER:uint = 529;
      
      public static const AWARD_CLOSE_CALL:uint = 530;
      
      public static const AWARD_FLAMETHROWER_ON_MAX:uint = 531;
      
      public static const AWARD_HUGE_KILL:uint = 532;
      
      public static const AWARD_MINIGUN_ON_MAX:uint = 533;
      
      public static const AWARD_ROBOCITY:uint = 534;
      
      public static const AWARD_SPACE:uint = 535;
      
      public static const AWARD_STRATOSPHERE:uint = 536;
      
      public static const AWARD_TAZER_ON_MAX:uint = 537;
      
      public static const AWARD_TRIPLE_KILL:uint = 538;
      
      private var _awardsAlreadyAchieved:Vector.<uint>;
      
      private var _awardGivenSounds:Dictionary;
      
      private var _awardNotGivenSounds:Dictionary;
      
      private var _world:World;
      
      private var _lastAwardId:uint;
      
      public function AwardsManager(param1:World)
      {
         super();
         if(!param1)
         {
            throw "ERROR! AwardsManager constructed with null world";
         }
         this._world = param1;
         this._awardsAlreadyAchieved = new Vector.<uint>();
         this._awardGivenSounds = new Dictionary();
         this._awardNotGivenSounds = new Dictionary();
         if(Boolean(MiniclipGameManager) && Boolean(MiniclipGameManager.ready))
         {
            MiniclipGameManager.services.addEventListener(AwardsEvent.SUCCESS,this.handleAwardsResponse,false,0,true);
            MiniclipGameManager.services.addEventListener(AwardsEvent.FAIL,this.handleAwardsResponse,false,0,true);
            MiniclipGameManager.services.addEventListener(AwardsEvent.ERROR,this.handleAwardsResponse,false,0,true);
         }
         this._awardGivenSounds[AWARD_BAZOOKA_ON_MAX] = ScrapAttackAudio.VOICE_NEW_AWARD_BAZOOKA_ON_MAX;
         this._awardGivenSounds[AWARD_BIG_WRECKAGE] = ScrapAttackAudio.VOICE_NEW_AWARD_BIG_WRECKAGE;
         this._awardGivenSounds[AWARD_BULLET_DODGER] = ScrapAttackAudio.VOICE_NEW_AWARD_BULLET_DODGER;
         this._awardGivenSounds[AWARD_CLOSE_CALL] = ScrapAttackAudio.VOICE_NEW_AWARD_CLOSE_CALL;
         this._awardGivenSounds[AWARD_FLAMETHROWER_ON_MAX] = ScrapAttackAudio.VOICE_NEW_AWARD_FLAMETHROWER_ON_MAX;
         this._awardGivenSounds[AWARD_HUGE_KILL] = ScrapAttackAudio.VOICE_NEW_AWARD_HUGE_KILL;
         this._awardGivenSounds[AWARD_MINIGUN_ON_MAX] = ScrapAttackAudio.VOICE_NEW_AWARD_MINIGUN_ON_MAX;
         this._awardGivenSounds[AWARD_ROBOCITY] = ScrapAttackAudio.VOICE_NEW_AWARD_ROBOCITY;
         this._awardGivenSounds[AWARD_SPACE] = ScrapAttackAudio.VOICE_NEW_AWARD_SPACE;
         this._awardGivenSounds[AWARD_STRATOSPHERE] = ScrapAttackAudio.VOICE_NEW_AWARD_STRATOSPHERE;
         this._awardGivenSounds[AWARD_TAZER_ON_MAX] = ScrapAttackAudio.VOICE_NEW_AWARD_TAZER_ON_MAX;
         this._awardGivenSounds[AWARD_TRIPLE_KILL] = ScrapAttackAudio.VOICE_NEW_AWARD_TRIPLE_KILL;
         this._awardNotGivenSounds[AWARD_BAZOOKA_ON_MAX] = ScrapAttackAudio.VOICE_BAZOOKA_ON_MAX;
         this._awardNotGivenSounds[AWARD_FLAMETHROWER_ON_MAX] = ScrapAttackAudio.VOICE_FLAMETHROWER_ON_MAX;
         this._awardNotGivenSounds[AWARD_MINIGUN_ON_MAX] = ScrapAttackAudio.VOICE_MINIGUN_ON_MAX;
         this._awardNotGivenSounds[AWARD_TAZER_ON_MAX] = ScrapAttackAudio.VOICE_TAZER_ON_MAX;
      }
      
      public function destroy() : void
      {
         if(Boolean(MiniclipGameManager) && Boolean(MiniclipGameManager.ready))
         {
            MiniclipGameManager.services.removeEventListener(AwardsEvent.SUCCESS,this.handleAwardsResponse);
            MiniclipGameManager.services.removeEventListener(AwardsEvent.FAIL,this.handleAwardsResponse);
            MiniclipGameManager.services.removeEventListener(AwardsEvent.ERROR,this.handleAwardsResponse);
         }
         this._world = null;
         this._awardsAlreadyAchieved = new Vector.<uint>();
         this._awardGivenSounds = new Dictionary();
         this._awardNotGivenSounds = new Dictionary();
      }
      
      public function getSoundForAwardGiven(param1:uint) : String
      {
         if(this._awardGivenSounds[param1])
         {
            return this._awardGivenSounds[param1];
         }
         return "";
      }
      
      public function getSoundForAwardNotGiven(param1:uint) : String
      {
         if(this._awardNotGivenSounds[param1])
         {
            return this._awardNotGivenSounds[param1];
         }
         return "";
      }
      
      public function giveAward(param1:uint) : void
      {
         this._lastAwardId = param1;
         if(this._awardsAlreadyAchieved.indexOf(param1) == -1)
         {
            this._awardsAlreadyAchieved.push(param1);
            MiniclipGameManager.services.giveAward(param1);
         }
         else
         {
            this._world.dispatchEvent(new GameEvent(GameEvent.AWARD_NOT_GIVEN,this._lastAwardId));
         }
      }
      
      private function handleAwardsResponse(param1:AwardsEvent) : void
      {
         var _loc2_:Object = null;
         if(param1.type == AwardsEvent.SUCCESS)
         {
            _loc2_ = param1.data;
            if(_loc2_)
            {
               this._awardsAlreadyAchieved.push(Number(_loc2_.id));
               this._world.dispatchEvent(new GameEvent(GameEvent.AWARD_GIVEN,Number(_loc2_.id)));
            }
         }
         else if(param1.type == AwardsEvent.FAIL)
         {
            this._world.dispatchEvent(new GameEvent(GameEvent.AWARD_NOT_GIVEN,this._lastAwardId));
         }
         else
         {
            this._world.dispatchEvent(new GameEvent(GameEvent.AWARD_NOT_GIVEN,this._lastAwardId));
         }
      }
   }
}

