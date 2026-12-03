package com.miniclip.scrapattack.sound
{
   import com.miniclip.scrapattack.sound.soundpools.CrossFadingPool;
   import com.miniclip.scrapattack.sound.soundpools.LimitedPool;
   import com.miniclip.scrapattack.sound.soundpools.RandomPool;
   import com.miniclip.scrapattack.sound.soundpools.SoundPool;
   import flash.events.TimerEvent;
   import flash.utils.Dictionary;
   
   public class ScrapAttackAudio extends SoundManager
   {
      
      public static const SOUND_VOLUME_VOICE:Number = 1;
      
      public static const SOUND_VOLUME_MUSIC:Number = 0.9;
      
      public static const SOUND_VOLUME_HIGH:Number = 0.6;
      
      public static const SOUND_VOLUME_MEDIUM:Number = 0.3;
      
      public static const SOUND_VOLUME_LOW:Number = 0.1;
      
      public static const TITLE_THEME:String = "TitleTheme";
      
      public static const GAME_THEME_01:String = "GameTheme01";
      
      public static const GAME_THEME_02:String = "GameTheme02";
      
      public static const GAME_THEME_03:String = "GameTheme03";
      
      public static const GAME_OVER_THEME:String = "GameOverTheme";
      
      public static const BOSS_FIGHT_THEME:String = "BossFightTheme";
      
      public static const TEST:String = "test";
      
      public static const ROBO_ME_HURT_01:String = "RoboMeHurt01";
      
      public static const ROBO_ME_FOOTSTEPS:String = "RoboMeFootsteps03";
      
      public static const BULLET_RICOCHET:String = "Ricochet01";
      
      public static const BULLET_RICOCHET_02:String = "Ricochet02";
      
      public static const BULLET_RICOCHET_03:String = "Ricochet03";
      
      public static const ROBO_ME_CHAIN_GUN_PREPARING:String = "RoboMeChainGunPreparing";
      
      public static const ROBO_ME_CHAIN_GUN_ROUND_01:String = "RoboMeChainGunRound05";
      
      public static const ROBO_ME_CHAIN_GUN_ROUND_02:String = "RoboMeChainGunRound06";
      
      public static const ROBO_ME_CHAIN_GUN_ROUND_03:String = "RoboMeChainGunRound07";
      
      public static const ROBO_ME_CHAIN_GUN_ROUND_04:String = "RoboMeChainGunRound08";
      
      public static const BAZOOKA_PREPARING:String = "BazookaPreparing";
      
      public static const BAZOOKA_MISSILE_FIRED_01:String = "BazookaMissileFired01";
      
      public static const BAZOOKA_MISSILE_FIRED_02:String = "BazookaMissileFired02";
      
      public static const BAZOOKA_MISSILE_FIRED_03:String = "BazookaMissileFired03";
      
      public static const BAZOOKA_MISSILE_FIRED_04:String = "BazookaMissileFired04";
      
      public static const TAZER_PREPARING:String = "TazerPreparing";
      
      public static const TAZER_BUZZING_01:String = "TazerBuzzing04";
      
      public static const TAZER_BUZZING_02:String = "TazerBuzzing01";
      
      public static const TAZER_BUZZING_03:String = "TazerBuzzing02";
      
      public static const TAZER_BUZZING_04:String = "TazerBuzzing03";
      
      public static const FLAMETHROWER_PREPARING:String = "FlamethrowerPreparing";
      
      public static const FLAMETHROWER_01:String = "Flamethrower04";
      
      public static const FLAMETHROWER_02:String = "Flamethrower04";
      
      public static const FLAMETHROWER_03:String = "Flamethrower04";
      
      public static const FLAMETHROWER_04:String = "Flamethrower04";
      
      public static const EXPLOSION_SMALL:String = "LargeExplosion05";
      
      public static const EXPLOSION_MEDIUM:String = "LargeExplosion04";
      
      public static const EXPLOSION_LARGE:String = "LargeExplosion03";
      
      public static const PICKED_UP_BONUS_11:String = "PickedUpBonus11";
      
      public static const PICKED_UP_BONUS_15:String = "PickedUpBonus15";
      
      public static const ENEMY_CHAIN_GUN_ROUND:String = "EnemyChainGunRound07";
      
      public static const ENEMY_HURT:String = "EnemyHit";
      
      public static const INSANE_SAW_CACKLE:String = "InsaneSawAttack";
      
      public static const INSANE_SAW_SAW_SPINNING:String = "InsaneSawSawSpinning";
      
      public static const JET_PACK_01:String = "JetPack01";
      
      public static const CRAZY_GUN_CACKLE:String = "CrazyGunCackle07";
      
      public static const CRAZY_GUN_THROWING_GRENADE:String = "CrazyGunThrowingGrenade08";
      
      public static const BLIMP_REVEALING_WEAPON:String = "BlimpRevealingWeapon02";
      
      public static const BLIMP_RETRACTING_WEAPON:String = "BlimpRetractingWeapon02";
      
      public static const BLIMP_DIVING:String = "BlimpDivingToDropGranades08";
      
      public static const VOICE_AWESOME:String = "VoiceAwesome";
      
      public static const VOICE_COME_ON:String = "VoiceComeOn";
      
      public static const VOICE_MACHINEGUN_UPGRADE:String = "VoiceMachineGunUpgrade";
      
      public static const VOICE_BAZOOKA:String = "VoiceBazooka";
      
      public static const VOICE_BAZOOKA_UPGRADE:String = "VoiceBazookaUpgrade";
      
      public static const VOICE_TAZER:String = "VoiceTazer";
      
      public static const VOICE_TAZER_UPGRADE:String = "VoiceTazerUpgrade";
      
      public static const VOICE_FLAMETHROWER:String = "VoiceFlamethrower";
      
      public static const VOICE_FLAMETHROWER_UPGRADE:String = "VoiceFlamethrowerUpgrade";
      
      public static const VOICE_HEAVY_ENEMY_ATTACKING:String = "VoiceHeavyEnemyAttacking";
      
      public static const VOICE_NEW_AWARD_BAZOOKA_ON_MAX:String = "VoiceNewAwardBazookaOnMax";
      
      public static const VOICE_BAZOOKA_ON_MAX:String = "VoiceBazookaOnMax";
      
      public static const VOICE_NEW_AWARD_FLAMETHROWER_ON_MAX:String = "VoiceNewAwardFlamethrowerOnMax";
      
      public static const VOICE_FLAMETHROWER_ON_MAX:String = "VoiceFlamethrowerOnMax";
      
      public static const VOICE_NEW_AWARD_TAZER_ON_MAX:String = "VoiceNewAwardTazerOnMax";
      
      public static const VOICE_TAZER_ON_MAX:String = "VoiceTazerOnMax";
      
      public static const VOICE_NEW_AWARD_MINIGUN_ON_MAX:String = "VoiceNewAwardMinigunOnMax";
      
      public static const VOICE_MINIGUN_ON_MAX:String = "VoiceMinigunOnMax";
      
      public static const VOICE_NEW_AWARD_CLOSE_CALL:String = "VoiceNewAwardCloseCall";
      
      public static const VOICE_NEW_AWARD_HUGE_KILL:String = "VoiceNewAwardHugeKill";
      
      public static const VOICE_NEW_AWARD_ROBOCITY:String = "VoiceNewAwardRoboCity";
      
      public static const VOICE_NEW_AWARD_SPACE:String = "VoiceNewAwardSpace";
      
      public static const VOICE_NEW_AWARD_STRATOSPHERE:String = "VoiceNewAwardStratosphere";
      
      public static const VOICE_NEW_AWARD_TRIPLE_KILL:String = "VoiceNewAwardTripleKill";
      
      public static const VOICE_NEW_AWARD_BIG_WRECKAGE:String = "VoiceNewAwardBigWreckage";
      
      public static const VOICE_NEW_AWARD_BULLET_DODGER:String = "VoiceNewAwardBulletDodger";
      
      public static const VOICE_ENERGY_LOW:String = "VoiceEnergyLow";
      
      public static const VOICE_ENERGY_RESTORED:String = "VoiceEnergyRestored";
      
      public static const VOICE_OUT_OF_ENERGY:String = "VoiceOutOfEnergy";
      
      public static const VOICE_NEW_HEIGHT_RECORD:String = "VoiceNewHeightRecord";
      
      public static const VOICE_JUNK_DROP:String = "VoiceJunkDrop";
      
      public static const VOICE_HIGHSCORES:String = "VoiceHighscores";
      
      public static const VOICE_MISSILES_FOLLOW_CROSSHAIRS:String = "VoiceMissilesFollowCrosshairs";
      
      public static const VOICE_USE_MOUSE_AND_KEYS:String = "VoiceUseMouseToShootAndArrowKeysToMove";
      
      public static const VOICE_USE_MOUSE_WHEEL:String = "VoiceUseMouseWheelToChangeWeapons";
      
      public static const VOICE_WELCOME:String = "VoiceWelcomeToRoboRampage";
      
      public static const PLAY:String = "playSound";
      
      private var _soundList:Dictionary;
      
      private var _soundFXInitialized:Boolean = false;
      
      private var _musicPool:SoundPool;
      
      public function ScrapAttackAudio()
      {
         super();
         this._soundList = new Dictionary();
         this.loadBackgroundMusic();
      }
      
      private function loadBackgroundMusic() : void
      {
         this._musicPool = new CrossFadingPool();
         this.loadSound(this._musicPool,TITLE_THEME,"assets.audio.TitleTheme",SOUND_VOLUME_MUSIC,true);
         addSoundPool(this._musicPool);
         var _loc1_:SoundPool = new SoundPool();
         this.loadSound(_loc1_,PLAY,"assets.audio.PlayButtonBazookaPreparing",0.3,false);
         addSoundPool(_loc1_);
      }
      
      public function initSoundFX() : void
      {
         var _loc1_:SoundPool = null;
         if(!this._soundFXInitialized)
         {
            this.loadSound(this._musicPool,GAME_THEME_01,"assets.audio." + GAME_THEME_01,SOUND_VOLUME_MUSIC,true);
            this.loadSound(this._musicPool,GAME_THEME_02,"assets.audio." + GAME_THEME_02,SOUND_VOLUME_MUSIC,true);
            this.loadSound(this._musicPool,GAME_THEME_03,"assets.audio." + GAME_THEME_03,SOUND_VOLUME_MUSIC,true);
            this.loadSound(this._musicPool,GAME_OVER_THEME,"assets.audio." + GAME_OVER_THEME,SOUND_VOLUME_MUSIC,true);
            this.loadSound(this._musicPool,BOSS_FIGHT_THEME,"assets.audio." + BOSS_FIGHT_THEME,SOUND_VOLUME_MUSIC,true);
            _loc1_ = new LimitedPool();
            this.loadSound(_loc1_,BLIMP_REVEALING_WEAPON,"assets.audio." + BLIMP_REVEALING_WEAPON,SOUND_VOLUME_LOW);
            this.loadSound(_loc1_,BLIMP_RETRACTING_WEAPON,"assets.audio." + BLIMP_RETRACTING_WEAPON,SOUND_VOLUME_MEDIUM);
            this.loadSound(_loc1_,BLIMP_DIVING,"assets.audio." + BLIMP_DIVING,SOUND_VOLUME_MEDIUM);
            this.loadSound(_loc1_,PICKED_UP_BONUS_11,"assets.audio." + PICKED_UP_BONUS_11,SOUND_VOLUME_HIGH);
            this.loadSound(_loc1_,PICKED_UP_BONUS_15,"assets.audio." + PICKED_UP_BONUS_15,SOUND_VOLUME_HIGH);
            addSoundPool(_loc1_);
            _loc1_ = new LimitedPool(LimitedPool.TYPE_LEAVE_OLD_SOUND);
            this.loadSound(_loc1_,VOICE_WELCOME,"assets.audio." + VOICE_WELCOME,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_JUNK_DROP,"assets.audio." + VOICE_JUNK_DROP,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_AWESOME,"assets.audio." + VOICE_AWESOME,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_COME_ON,"assets.audio." + VOICE_COME_ON,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_MACHINEGUN_UPGRADE,"assets.audio." + VOICE_MACHINEGUN_UPGRADE,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_BAZOOKA,"assets.audio." + VOICE_BAZOOKA,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_BAZOOKA_UPGRADE,"assets.audio." + VOICE_BAZOOKA_UPGRADE,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_TAZER,"assets.audio." + VOICE_TAZER,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_TAZER_UPGRADE,"assets.audio." + VOICE_TAZER_UPGRADE,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_FLAMETHROWER,"assets.audio." + VOICE_FLAMETHROWER,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_FLAMETHROWER_UPGRADE,"assets.audio." + VOICE_FLAMETHROWER_UPGRADE,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_HEAVY_ENEMY_ATTACKING,"assets.audio." + VOICE_HEAVY_ENEMY_ATTACKING,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_NEW_AWARD_BAZOOKA_ON_MAX,"assets.audio." + VOICE_NEW_AWARD_BAZOOKA_ON_MAX,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_BAZOOKA_ON_MAX,"assets.audio." + VOICE_NEW_AWARD_BAZOOKA_ON_MAX,SOUND_VOLUME_VOICE,false,1000);
            this.loadSound(_loc1_,VOICE_NEW_AWARD_FLAMETHROWER_ON_MAX,"assets.audio." + VOICE_NEW_AWARD_FLAMETHROWER_ON_MAX,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_FLAMETHROWER_ON_MAX,"assets.audio." + VOICE_NEW_AWARD_FLAMETHROWER_ON_MAX,SOUND_VOLUME_VOICE,false,1000);
            this.loadSound(_loc1_,VOICE_NEW_AWARD_TAZER_ON_MAX,"assets.audio." + VOICE_NEW_AWARD_TAZER_ON_MAX,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_TAZER_ON_MAX,"assets.audio." + VOICE_NEW_AWARD_TAZER_ON_MAX,SOUND_VOLUME_VOICE,false,1000);
            this.loadSound(_loc1_,VOICE_NEW_AWARD_MINIGUN_ON_MAX,"assets.audio." + VOICE_NEW_AWARD_MINIGUN_ON_MAX,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_MINIGUN_ON_MAX,"assets.audio." + VOICE_NEW_AWARD_MINIGUN_ON_MAX,SOUND_VOLUME_VOICE,false,1000);
            this.loadSound(_loc1_,VOICE_NEW_AWARD_CLOSE_CALL,"assets.audio." + VOICE_NEW_AWARD_CLOSE_CALL,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_NEW_AWARD_HUGE_KILL,"assets.audio." + VOICE_NEW_AWARD_HUGE_KILL,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_NEW_AWARD_ROBOCITY,"assets.audio." + VOICE_NEW_AWARD_ROBOCITY,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_NEW_AWARD_SPACE,"assets.audio." + VOICE_NEW_AWARD_SPACE,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_NEW_AWARD_STRATOSPHERE,"assets.audio." + VOICE_NEW_AWARD_STRATOSPHERE,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_NEW_AWARD_TRIPLE_KILL,"assets.audio." + VOICE_NEW_AWARD_TRIPLE_KILL,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_NEW_AWARD_BIG_WRECKAGE,"assets.audio." + VOICE_NEW_AWARD_BIG_WRECKAGE,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_NEW_AWARD_BULLET_DODGER,"assets.audio." + VOICE_NEW_AWARD_BULLET_DODGER,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_HIGHSCORES,"assets.audio." + VOICE_HIGHSCORES,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_MISSILES_FOLLOW_CROSSHAIRS,"assets.audio." + VOICE_MISSILES_FOLLOW_CROSSHAIRS,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_ENERGY_LOW,"assets.audio." + VOICE_ENERGY_LOW,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_ENERGY_RESTORED,"assets.audio." + VOICE_ENERGY_RESTORED,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_OUT_OF_ENERGY,"assets.audio." + VOICE_OUT_OF_ENERGY,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_NEW_HEIGHT_RECORD,"assets.audio." + VOICE_NEW_HEIGHT_RECORD,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_USE_MOUSE_AND_KEYS,"assets.audio." + VOICE_USE_MOUSE_AND_KEYS,SOUND_VOLUME_VOICE);
            this.loadSound(_loc1_,VOICE_USE_MOUSE_WHEEL,"assets.audio." + VOICE_USE_MOUSE_WHEEL,SOUND_VOLUME_VOICE);
            addSoundPool(_loc1_);
            _loc1_ = new RandomPool();
            this.loadSound(_loc1_,BULLET_RICOCHET,"assets.audio." + BULLET_RICOCHET,SOUND_VOLUME_LOW);
            this.loadSound(_loc1_,BULLET_RICOCHET_02,"assets.audio." + BULLET_RICOCHET_02,SOUND_VOLUME_LOW);
            this.loadSound(_loc1_,BULLET_RICOCHET_03,"assets.audio." + BULLET_RICOCHET_03,SOUND_VOLUME_LOW);
            addSoundPool(_loc1_);
            _loc1_ = new LimitedPool();
            this.loadSound(_loc1_,ROBO_ME_FOOTSTEPS,"assets.audio." + ROBO_ME_FOOTSTEPS,SOUND_VOLUME_LOW,true);
            addSoundPool(_loc1_);
            _loc1_ = new LimitedPool();
            this.loadSound(_loc1_,ROBO_ME_HURT_01,"assets.audio.RoboMeHurt01",SOUND_VOLUME_MEDIUM);
            addSoundPool(_loc1_);
            _loc1_ = new SoundPool();
            this.loadSound(_loc1_,ROBO_ME_CHAIN_GUN_ROUND_01,"assets.audio." + ROBO_ME_CHAIN_GUN_ROUND_01,SOUND_VOLUME_LOW);
            this.loadSound(_loc1_,ROBO_ME_CHAIN_GUN_ROUND_02,"assets.audio." + ROBO_ME_CHAIN_GUN_ROUND_02,SOUND_VOLUME_LOW);
            this.loadSound(_loc1_,ROBO_ME_CHAIN_GUN_ROUND_03,"assets.audio." + ROBO_ME_CHAIN_GUN_ROUND_03,SOUND_VOLUME_LOW);
            this.loadSound(_loc1_,ROBO_ME_CHAIN_GUN_ROUND_04,"assets.audio." + ROBO_ME_CHAIN_GUN_ROUND_04,SOUND_VOLUME_LOW);
            addSoundPool(_loc1_);
            _loc1_ = new SoundPool();
            this.loadSound(_loc1_,BAZOOKA_MISSILE_FIRED_01,"assets.audio.BazookaMissileFired01",SOUND_VOLUME_MEDIUM);
            this.loadSound(_loc1_,BAZOOKA_MISSILE_FIRED_02,"assets.audio.BazookaMissileFired02",SOUND_VOLUME_MEDIUM);
            this.loadSound(_loc1_,BAZOOKA_MISSILE_FIRED_03,"assets.audio.BazookaMissileFired03",SOUND_VOLUME_MEDIUM);
            this.loadSound(_loc1_,BAZOOKA_MISSILE_FIRED_04,"assets.audio.BazookaMissileFired04",SOUND_VOLUME_MEDIUM);
            addSoundPool(_loc1_);
            _loc1_ = new SoundPool();
            this.loadSound(_loc1_,FLAMETHROWER_01,"assets.audio." + FLAMETHROWER_01,SOUND_VOLUME_LOW,true);
            this.loadSound(_loc1_,FLAMETHROWER_02,"assets.audio." + FLAMETHROWER_02,SOUND_VOLUME_MEDIUM,true);
            this.loadSound(_loc1_,FLAMETHROWER_03,"assets.audio." + FLAMETHROWER_03,SOUND_VOLUME_MEDIUM,true);
            this.loadSound(_loc1_,FLAMETHROWER_04,"assets.audio." + FLAMETHROWER_04,SOUND_VOLUME_MEDIUM,true);
            addSoundPool(_loc1_);
            _loc1_ = new LimitedPool();
            this.loadSound(_loc1_,EXPLOSION_SMALL,"assets.audio." + EXPLOSION_SMALL,SOUND_VOLUME_HIGH);
            this.loadSound(_loc1_,EXPLOSION_MEDIUM,"assets.audio." + EXPLOSION_MEDIUM,SOUND_VOLUME_MEDIUM);
            this.loadSound(_loc1_,EXPLOSION_LARGE,"assets.audio." + EXPLOSION_LARGE,SOUND_VOLUME_MEDIUM);
            addSoundPool(_loc1_);
            _loc1_ = new SoundPool();
            this.loadSound(_loc1_,ENEMY_CHAIN_GUN_ROUND,"assets.audio." + ENEMY_CHAIN_GUN_ROUND,SOUND_VOLUME_LOW);
            this.loadSound(_loc1_,INSANE_SAW_CACKLE,"assets.audio." + INSANE_SAW_CACKLE,SOUND_VOLUME_LOW);
            addSoundPool(_loc1_);
            _loc1_ = new LimitedPool(LimitedPool.TYPE_LEAVE_OLD_SOUND);
            this.loadSound(_loc1_,INSANE_SAW_SAW_SPINNING,"assets.audio.InsaneSawSawSpinning",SOUND_VOLUME_LOW,true);
            addSoundPool(_loc1_);
            _loc1_ = new SoundPool();
            this.loadSound(_loc1_,CRAZY_GUN_CACKLE,"assets.audio." + CRAZY_GUN_CACKLE,0.3);
            this.loadSound(_loc1_,CRAZY_GUN_THROWING_GRENADE,"assets.audio." + CRAZY_GUN_THROWING_GRENADE,SOUND_VOLUME_MEDIUM);
            this.loadSound(_loc1_,JET_PACK_01,"assets.audio." + JET_PACK_01,SOUND_VOLUME_MEDIUM,true);
            addSoundPool(_loc1_);
            _loc1_ = new LimitedPool();
            this.loadSound(_loc1_,ENEMY_HURT,"assets.audio." + ENEMY_HURT,SOUND_VOLUME_LOW);
            addSoundPool(_loc1_);
            _loc1_ = new SoundPool();
            this.loadSound(_loc1_,TAZER_BUZZING_01,"assets.audio." + TAZER_BUZZING_01,SOUND_VOLUME_HIGH);
            this.loadSound(_loc1_,TAZER_BUZZING_02,"assets.audio." + TAZER_BUZZING_02,SOUND_VOLUME_HIGH);
            this.loadSound(_loc1_,TAZER_BUZZING_03,"assets.audio." + TAZER_BUZZING_03,SOUND_VOLUME_HIGH);
            this.loadSound(_loc1_,TAZER_BUZZING_04,"assets.audio." + TAZER_BUZZING_04,SOUND_VOLUME_HIGH);
            addSoundPool(_loc1_);
            _loc1_ = new LimitedPool(LimitedPool.TYPE_REPLACE_OLD_SOUND);
            this.loadSound(_loc1_,ROBO_ME_CHAIN_GUN_PREPARING,"assets.audio." + ROBO_ME_CHAIN_GUN_PREPARING,SOUND_VOLUME_HIGH,false,10);
            this.loadSound(_loc1_,BAZOOKA_PREPARING,"assets.audio.BazookaPreparing",SOUND_VOLUME_HIGH);
            this.loadSound(_loc1_,FLAMETHROWER_PREPARING,"assets.audio." + FLAMETHROWER_PREPARING,SOUND_VOLUME_HIGH);
            this.loadSound(_loc1_,TAZER_PREPARING,"assets.audio." + TAZER_PREPARING,SOUND_VOLUME_HIGH);
            addSoundPool(_loc1_);
            this._soundFXInitialized = true;
         }
      }
      
      private function loadSound(param1:SoundPool, param2:String, param3:String, param4:Number = 1, param5:Boolean = false, param6:Number = 0) : void
      {
         param1.loadSound(new SoundProperties(param2,param3,param4,param5,param6));
         this._soundList[param2] = param1;
      }
      
      public function play(param1:String, param2:int = -1, param3:int = -1) : void
      {
         var _loc4_:PlayDelay = null;
         var _loc5_:SoundPool = null;
         if(param3 > 0)
         {
            _loc4_ = new PlayDelay(param3,param1,param2);
            _loc4_.addEventListener(TimerEvent.TIMER,this.handlePlayDelayTimerComplete,false,0,false);
            _loc4_.start();
         }
         else
         {
            _loc5_ = this._soundList[param1] as SoundPool;
            if(_loc5_ != null)
            {
               _loc5_.play(param1,param2);
            }
         }
      }
      
      public function stop(param1:String) : void
      {
         var _loc2_:SoundPool = this._soundList[param1] as SoundPool;
         if(_loc2_ != null)
         {
            _loc2_.stop(param1);
         }
      }
      
      private function handlePlayDelayTimerComplete(param1:TimerEvent) : void
      {
         var _loc2_:PlayDelay = param1.target as PlayDelay;
         var _loc3_:SoundPool = this._soundList[_loc2_.name] as SoundPool;
         if(_loc3_ != null)
         {
            _loc3_.play(_loc2_.name,_loc2_.position);
         }
      }
   }
}

