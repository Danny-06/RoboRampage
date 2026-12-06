// com.miniclip.scrapattack.sound.ScrapAttackAudio
//
// The constants and initSoundFX's loadSound calls were converted from the decompiled file by a script that accepts
// only the expected shapes; the rest is ported by hand. _soundList, a Dictionary keyed by sound name, is a Map.
import { as, int } from '../../../../../flash/as3';
import { TimerEvent } from '../../../../../flash/events/TimerEvent';
import { PlayDelay } from './PlayDelay';
import { SoundManager } from './SoundManager';
import { SoundProperties } from './SoundProperties';
import { CrossFadingPool } from './soundpools/CrossFadingPool';
import { LimitedPool } from './soundpools/LimitedPool';
import { RandomPool } from './soundpools/RandomPool';
import { SoundPool } from './soundpools/SoundPool';

export class ScrapAttackAudio extends SoundManager {
  static readonly SOUND_VOLUME_VOICE = 1;

  static readonly SOUND_VOLUME_MUSIC = 0.9;

  static readonly SOUND_VOLUME_HIGH = 0.6;

  static readonly SOUND_VOLUME_MEDIUM = 0.3;

  static readonly SOUND_VOLUME_LOW = 0.1;

  static readonly TITLE_THEME = 'TitleTheme';

  static readonly GAME_THEME_01 = 'GameTheme01';

  static readonly GAME_THEME_02 = 'GameTheme02';

  static readonly GAME_THEME_03 = 'GameTheme03';

  static readonly GAME_OVER_THEME = 'GameOverTheme';

  static readonly BOSS_FIGHT_THEME = 'BossFightTheme';

  static readonly TEST = 'test';

  static readonly ROBO_ME_HURT_01 = 'RoboMeHurt01';

  static readonly ROBO_ME_FOOTSTEPS = 'RoboMeFootsteps03';

  static readonly BULLET_RICOCHET = 'Ricochet01';

  static readonly BULLET_RICOCHET_02 = 'Ricochet02';

  static readonly BULLET_RICOCHET_03 = 'Ricochet03';

  static readonly ROBO_ME_CHAIN_GUN_PREPARING = 'RoboMeChainGunPreparing';

  static readonly ROBO_ME_CHAIN_GUN_ROUND_01 = 'RoboMeChainGunRound05';

  static readonly ROBO_ME_CHAIN_GUN_ROUND_02 = 'RoboMeChainGunRound06';

  static readonly ROBO_ME_CHAIN_GUN_ROUND_03 = 'RoboMeChainGunRound07';

  static readonly ROBO_ME_CHAIN_GUN_ROUND_04 = 'RoboMeChainGunRound08';

  static readonly BAZOOKA_PREPARING = 'BazookaPreparing';

  static readonly BAZOOKA_MISSILE_FIRED_01 = 'BazookaMissileFired01';

  static readonly BAZOOKA_MISSILE_FIRED_02 = 'BazookaMissileFired02';

  static readonly BAZOOKA_MISSILE_FIRED_03 = 'BazookaMissileFired03';

  static readonly BAZOOKA_MISSILE_FIRED_04 = 'BazookaMissileFired04';

  static readonly TAZER_PREPARING = 'TazerPreparing';

  static readonly TAZER_BUZZING_01 = 'TazerBuzzing04';

  static readonly TAZER_BUZZING_02 = 'TazerBuzzing01';

  static readonly TAZER_BUZZING_03 = 'TazerBuzzing02';

  static readonly TAZER_BUZZING_04 = 'TazerBuzzing03';

  static readonly FLAMETHROWER_PREPARING = 'FlamethrowerPreparing';

  static readonly FLAMETHROWER_01 = 'Flamethrower04';

  static readonly FLAMETHROWER_02 = 'Flamethrower04';

  static readonly FLAMETHROWER_03 = 'Flamethrower04';

  static readonly FLAMETHROWER_04 = 'Flamethrower04';

  static readonly EXPLOSION_SMALL = 'LargeExplosion05';

  static readonly EXPLOSION_MEDIUM = 'LargeExplosion04';

  static readonly EXPLOSION_LARGE = 'LargeExplosion03';

  static readonly PICKED_UP_BONUS_11 = 'PickedUpBonus11';

  static readonly PICKED_UP_BONUS_15 = 'PickedUpBonus15';

  static readonly ENEMY_CHAIN_GUN_ROUND = 'EnemyChainGunRound07';

  static readonly ENEMY_HURT = 'EnemyHit';

  static readonly INSANE_SAW_CACKLE = 'InsaneSawAttack';

  static readonly INSANE_SAW_SAW_SPINNING = 'InsaneSawSawSpinning';

  static readonly JET_PACK_01 = 'JetPack01';

  static readonly CRAZY_GUN_CACKLE = 'CrazyGunCackle07';

  static readonly CRAZY_GUN_THROWING_GRENADE = 'CrazyGunThrowingGrenade08';

  static readonly BLIMP_REVEALING_WEAPON = 'BlimpRevealingWeapon02';

  static readonly BLIMP_RETRACTING_WEAPON = 'BlimpRetractingWeapon02';

  static readonly BLIMP_DIVING = 'BlimpDivingToDropGranades08';

  static readonly VOICE_AWESOME = 'VoiceAwesome';

  static readonly VOICE_COME_ON = 'VoiceComeOn';

  static readonly VOICE_MACHINEGUN_UPGRADE = 'VoiceMachineGunUpgrade';

  static readonly VOICE_BAZOOKA = 'VoiceBazooka';

  static readonly VOICE_BAZOOKA_UPGRADE = 'VoiceBazookaUpgrade';

  static readonly VOICE_TAZER = 'VoiceTazer';

  static readonly VOICE_TAZER_UPGRADE = 'VoiceTazerUpgrade';

  static readonly VOICE_FLAMETHROWER = 'VoiceFlamethrower';

  static readonly VOICE_FLAMETHROWER_UPGRADE = 'VoiceFlamethrowerUpgrade';

  static readonly VOICE_HEAVY_ENEMY_ATTACKING = 'VoiceHeavyEnemyAttacking';

  static readonly VOICE_NEW_AWARD_BAZOOKA_ON_MAX = 'VoiceNewAwardBazookaOnMax';

  static readonly VOICE_BAZOOKA_ON_MAX = 'VoiceBazookaOnMax';

  static readonly VOICE_NEW_AWARD_FLAMETHROWER_ON_MAX = 'VoiceNewAwardFlamethrowerOnMax';

  static readonly VOICE_FLAMETHROWER_ON_MAX = 'VoiceFlamethrowerOnMax';

  static readonly VOICE_NEW_AWARD_TAZER_ON_MAX = 'VoiceNewAwardTazerOnMax';

  static readonly VOICE_TAZER_ON_MAX = 'VoiceTazerOnMax';

  static readonly VOICE_NEW_AWARD_MINIGUN_ON_MAX = 'VoiceNewAwardMinigunOnMax';

  static readonly VOICE_MINIGUN_ON_MAX = 'VoiceMinigunOnMax';

  static readonly VOICE_NEW_AWARD_CLOSE_CALL = 'VoiceNewAwardCloseCall';

  static readonly VOICE_NEW_AWARD_HUGE_KILL = 'VoiceNewAwardHugeKill';

  static readonly VOICE_NEW_AWARD_ROBOCITY = 'VoiceNewAwardRoboCity';

  static readonly VOICE_NEW_AWARD_SPACE = 'VoiceNewAwardSpace';

  static readonly VOICE_NEW_AWARD_STRATOSPHERE = 'VoiceNewAwardStratosphere';

  static readonly VOICE_NEW_AWARD_TRIPLE_KILL = 'VoiceNewAwardTripleKill';

  static readonly VOICE_NEW_AWARD_BIG_WRECKAGE = 'VoiceNewAwardBigWreckage';

  static readonly VOICE_NEW_AWARD_BULLET_DODGER = 'VoiceNewAwardBulletDodger';

  static readonly VOICE_ENERGY_LOW = 'VoiceEnergyLow';

  static readonly VOICE_ENERGY_RESTORED = 'VoiceEnergyRestored';

  static readonly VOICE_OUT_OF_ENERGY = 'VoiceOutOfEnergy';

  static readonly VOICE_NEW_HEIGHT_RECORD = 'VoiceNewHeightRecord';

  static readonly VOICE_JUNK_DROP = 'VoiceJunkDrop';

  static readonly VOICE_HIGHSCORES = 'VoiceHighscores';

  static readonly VOICE_MISSILES_FOLLOW_CROSSHAIRS = 'VoiceMissilesFollowCrosshairs';

  static readonly VOICE_USE_MOUSE_AND_KEYS = 'VoiceUseMouseToShootAndArrowKeysToMove';

  static readonly VOICE_USE_MOUSE_WHEEL = 'VoiceUseMouseWheelToChangeWeapons';

  static readonly VOICE_WELCOME = 'VoiceWelcomeToRoboRampage';

  static readonly PLAY = 'playSound';

  private _soundList: Map<string, SoundPool>;

  private _soundFXInitialized = false;

  private _musicPool: SoundPool | null = null;

  constructor() {
    super();
    this._soundList = new Map();
    this.loadBackgroundMusic();
  }

  private loadBackgroundMusic(): void {
    this._musicPool = new CrossFadingPool();
    this.loadSound(
      this._musicPool,
      ScrapAttackAudio.TITLE_THEME,
      'assets.audio.TitleTheme',
      ScrapAttackAudio.SOUND_VOLUME_MUSIC,
      true,
    );
    this.addSoundPool(this._musicPool);
    const _loc1_ = new SoundPool();
    this.loadSound(_loc1_, ScrapAttackAudio.PLAY, 'assets.audio.PlayButtonBazookaPreparing', 0.3, false);
    this.addSoundPool(_loc1_);
  }

  initSoundFX(): void {
    let _loc1_: SoundPool | null = null;
    if (!this._soundFXInitialized) {
      this.loadSound(
        this._musicPool!,
        ScrapAttackAudio.GAME_THEME_01,
        'assets.audio.' + ScrapAttackAudio.GAME_THEME_01,
        ScrapAttackAudio.SOUND_VOLUME_MUSIC,
        true,
      );
      this.loadSound(
        this._musicPool!,
        ScrapAttackAudio.GAME_THEME_02,
        'assets.audio.' + ScrapAttackAudio.GAME_THEME_02,
        ScrapAttackAudio.SOUND_VOLUME_MUSIC,
        true,
      );
      this.loadSound(
        this._musicPool!,
        ScrapAttackAudio.GAME_THEME_03,
        'assets.audio.' + ScrapAttackAudio.GAME_THEME_03,
        ScrapAttackAudio.SOUND_VOLUME_MUSIC,
        true,
      );
      this.loadSound(
        this._musicPool!,
        ScrapAttackAudio.GAME_OVER_THEME,
        'assets.audio.' + ScrapAttackAudio.GAME_OVER_THEME,
        ScrapAttackAudio.SOUND_VOLUME_MUSIC,
        true,
      );
      this.loadSound(
        this._musicPool!,
        ScrapAttackAudio.BOSS_FIGHT_THEME,
        'assets.audio.' + ScrapAttackAudio.BOSS_FIGHT_THEME,
        ScrapAttackAudio.SOUND_VOLUME_MUSIC,
        true,
      );
      _loc1_ = new LimitedPool();
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.BLIMP_REVEALING_WEAPON,
        'assets.audio.' + ScrapAttackAudio.BLIMP_REVEALING_WEAPON,
        ScrapAttackAudio.SOUND_VOLUME_LOW,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.BLIMP_RETRACTING_WEAPON,
        'assets.audio.' + ScrapAttackAudio.BLIMP_RETRACTING_WEAPON,
        ScrapAttackAudio.SOUND_VOLUME_MEDIUM,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.BLIMP_DIVING,
        'assets.audio.' + ScrapAttackAudio.BLIMP_DIVING,
        ScrapAttackAudio.SOUND_VOLUME_MEDIUM,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.PICKED_UP_BONUS_11,
        'assets.audio.' + ScrapAttackAudio.PICKED_UP_BONUS_11,
        ScrapAttackAudio.SOUND_VOLUME_HIGH,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.PICKED_UP_BONUS_15,
        'assets.audio.' + ScrapAttackAudio.PICKED_UP_BONUS_15,
        ScrapAttackAudio.SOUND_VOLUME_HIGH,
      );
      this.addSoundPool(_loc1_);
      _loc1_ = new LimitedPool(LimitedPool.TYPE_LEAVE_OLD_SOUND);
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_WELCOME,
        'assets.audio.' + ScrapAttackAudio.VOICE_WELCOME,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_JUNK_DROP,
        'assets.audio.' + ScrapAttackAudio.VOICE_JUNK_DROP,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_AWESOME,
        'assets.audio.' + ScrapAttackAudio.VOICE_AWESOME,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_COME_ON,
        'assets.audio.' + ScrapAttackAudio.VOICE_COME_ON,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_MACHINEGUN_UPGRADE,
        'assets.audio.' + ScrapAttackAudio.VOICE_MACHINEGUN_UPGRADE,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_BAZOOKA,
        'assets.audio.' + ScrapAttackAudio.VOICE_BAZOOKA,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_BAZOOKA_UPGRADE,
        'assets.audio.' + ScrapAttackAudio.VOICE_BAZOOKA_UPGRADE,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_TAZER,
        'assets.audio.' + ScrapAttackAudio.VOICE_TAZER,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_TAZER_UPGRADE,
        'assets.audio.' + ScrapAttackAudio.VOICE_TAZER_UPGRADE,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_FLAMETHROWER,
        'assets.audio.' + ScrapAttackAudio.VOICE_FLAMETHROWER,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_FLAMETHROWER_UPGRADE,
        'assets.audio.' + ScrapAttackAudio.VOICE_FLAMETHROWER_UPGRADE,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_HEAVY_ENEMY_ATTACKING,
        'assets.audio.' + ScrapAttackAudio.VOICE_HEAVY_ENEMY_ATTACKING,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_NEW_AWARD_BAZOOKA_ON_MAX,
        'assets.audio.' + ScrapAttackAudio.VOICE_NEW_AWARD_BAZOOKA_ON_MAX,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_BAZOOKA_ON_MAX,
        'assets.audio.' + ScrapAttackAudio.VOICE_NEW_AWARD_BAZOOKA_ON_MAX,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
        false,
        1000,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_NEW_AWARD_FLAMETHROWER_ON_MAX,
        'assets.audio.' + ScrapAttackAudio.VOICE_NEW_AWARD_FLAMETHROWER_ON_MAX,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_FLAMETHROWER_ON_MAX,
        'assets.audio.' + ScrapAttackAudio.VOICE_NEW_AWARD_FLAMETHROWER_ON_MAX,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
        false,
        1000,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_NEW_AWARD_TAZER_ON_MAX,
        'assets.audio.' + ScrapAttackAudio.VOICE_NEW_AWARD_TAZER_ON_MAX,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_TAZER_ON_MAX,
        'assets.audio.' + ScrapAttackAudio.VOICE_NEW_AWARD_TAZER_ON_MAX,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
        false,
        1000,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_NEW_AWARD_MINIGUN_ON_MAX,
        'assets.audio.' + ScrapAttackAudio.VOICE_NEW_AWARD_MINIGUN_ON_MAX,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_MINIGUN_ON_MAX,
        'assets.audio.' + ScrapAttackAudio.VOICE_NEW_AWARD_MINIGUN_ON_MAX,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
        false,
        1000,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_NEW_AWARD_CLOSE_CALL,
        'assets.audio.' + ScrapAttackAudio.VOICE_NEW_AWARD_CLOSE_CALL,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_NEW_AWARD_HUGE_KILL,
        'assets.audio.' + ScrapAttackAudio.VOICE_NEW_AWARD_HUGE_KILL,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_NEW_AWARD_ROBOCITY,
        'assets.audio.' + ScrapAttackAudio.VOICE_NEW_AWARD_ROBOCITY,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_NEW_AWARD_SPACE,
        'assets.audio.' + ScrapAttackAudio.VOICE_NEW_AWARD_SPACE,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_NEW_AWARD_STRATOSPHERE,
        'assets.audio.' + ScrapAttackAudio.VOICE_NEW_AWARD_STRATOSPHERE,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_NEW_AWARD_TRIPLE_KILL,
        'assets.audio.' + ScrapAttackAudio.VOICE_NEW_AWARD_TRIPLE_KILL,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_NEW_AWARD_BIG_WRECKAGE,
        'assets.audio.' + ScrapAttackAudio.VOICE_NEW_AWARD_BIG_WRECKAGE,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_NEW_AWARD_BULLET_DODGER,
        'assets.audio.' + ScrapAttackAudio.VOICE_NEW_AWARD_BULLET_DODGER,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_HIGHSCORES,
        'assets.audio.' + ScrapAttackAudio.VOICE_HIGHSCORES,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_MISSILES_FOLLOW_CROSSHAIRS,
        'assets.audio.' + ScrapAttackAudio.VOICE_MISSILES_FOLLOW_CROSSHAIRS,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_ENERGY_LOW,
        'assets.audio.' + ScrapAttackAudio.VOICE_ENERGY_LOW,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_ENERGY_RESTORED,
        'assets.audio.' + ScrapAttackAudio.VOICE_ENERGY_RESTORED,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_OUT_OF_ENERGY,
        'assets.audio.' + ScrapAttackAudio.VOICE_OUT_OF_ENERGY,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_NEW_HEIGHT_RECORD,
        'assets.audio.' + ScrapAttackAudio.VOICE_NEW_HEIGHT_RECORD,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_USE_MOUSE_AND_KEYS,
        'assets.audio.' + ScrapAttackAudio.VOICE_USE_MOUSE_AND_KEYS,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.VOICE_USE_MOUSE_WHEEL,
        'assets.audio.' + ScrapAttackAudio.VOICE_USE_MOUSE_WHEEL,
        ScrapAttackAudio.SOUND_VOLUME_VOICE,
      );
      this.addSoundPool(_loc1_);
      _loc1_ = new RandomPool();
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.BULLET_RICOCHET,
        'assets.audio.' + ScrapAttackAudio.BULLET_RICOCHET,
        ScrapAttackAudio.SOUND_VOLUME_LOW,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.BULLET_RICOCHET_02,
        'assets.audio.' + ScrapAttackAudio.BULLET_RICOCHET_02,
        ScrapAttackAudio.SOUND_VOLUME_LOW,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.BULLET_RICOCHET_03,
        'assets.audio.' + ScrapAttackAudio.BULLET_RICOCHET_03,
        ScrapAttackAudio.SOUND_VOLUME_LOW,
      );
      this.addSoundPool(_loc1_);
      _loc1_ = new LimitedPool();
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.ROBO_ME_FOOTSTEPS,
        'assets.audio.' + ScrapAttackAudio.ROBO_ME_FOOTSTEPS,
        ScrapAttackAudio.SOUND_VOLUME_LOW,
        true,
      );
      this.addSoundPool(_loc1_);
      _loc1_ = new LimitedPool();
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.ROBO_ME_HURT_01,
        'assets.audio.RoboMeHurt01',
        ScrapAttackAudio.SOUND_VOLUME_MEDIUM,
      );
      this.addSoundPool(_loc1_);
      _loc1_ = new SoundPool();
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.ROBO_ME_CHAIN_GUN_ROUND_01,
        'assets.audio.' + ScrapAttackAudio.ROBO_ME_CHAIN_GUN_ROUND_01,
        ScrapAttackAudio.SOUND_VOLUME_LOW,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.ROBO_ME_CHAIN_GUN_ROUND_02,
        'assets.audio.' + ScrapAttackAudio.ROBO_ME_CHAIN_GUN_ROUND_02,
        ScrapAttackAudio.SOUND_VOLUME_LOW,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.ROBO_ME_CHAIN_GUN_ROUND_03,
        'assets.audio.' + ScrapAttackAudio.ROBO_ME_CHAIN_GUN_ROUND_03,
        ScrapAttackAudio.SOUND_VOLUME_LOW,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.ROBO_ME_CHAIN_GUN_ROUND_04,
        'assets.audio.' + ScrapAttackAudio.ROBO_ME_CHAIN_GUN_ROUND_04,
        ScrapAttackAudio.SOUND_VOLUME_LOW,
      );
      this.addSoundPool(_loc1_);
      _loc1_ = new SoundPool();
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.BAZOOKA_MISSILE_FIRED_01,
        'assets.audio.BazookaMissileFired01',
        ScrapAttackAudio.SOUND_VOLUME_MEDIUM,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.BAZOOKA_MISSILE_FIRED_02,
        'assets.audio.BazookaMissileFired02',
        ScrapAttackAudio.SOUND_VOLUME_MEDIUM,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.BAZOOKA_MISSILE_FIRED_03,
        'assets.audio.BazookaMissileFired03',
        ScrapAttackAudio.SOUND_VOLUME_MEDIUM,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.BAZOOKA_MISSILE_FIRED_04,
        'assets.audio.BazookaMissileFired04',
        ScrapAttackAudio.SOUND_VOLUME_MEDIUM,
      );
      this.addSoundPool(_loc1_);
      _loc1_ = new SoundPool();
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.FLAMETHROWER_01,
        'assets.audio.' + ScrapAttackAudio.FLAMETHROWER_01,
        ScrapAttackAudio.SOUND_VOLUME_LOW,
        true,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.FLAMETHROWER_02,
        'assets.audio.' + ScrapAttackAudio.FLAMETHROWER_02,
        ScrapAttackAudio.SOUND_VOLUME_MEDIUM,
        true,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.FLAMETHROWER_03,
        'assets.audio.' + ScrapAttackAudio.FLAMETHROWER_03,
        ScrapAttackAudio.SOUND_VOLUME_MEDIUM,
        true,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.FLAMETHROWER_04,
        'assets.audio.' + ScrapAttackAudio.FLAMETHROWER_04,
        ScrapAttackAudio.SOUND_VOLUME_MEDIUM,
        true,
      );
      this.addSoundPool(_loc1_);
      _loc1_ = new LimitedPool();
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.EXPLOSION_SMALL,
        'assets.audio.' + ScrapAttackAudio.EXPLOSION_SMALL,
        ScrapAttackAudio.SOUND_VOLUME_HIGH,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.EXPLOSION_MEDIUM,
        'assets.audio.' + ScrapAttackAudio.EXPLOSION_MEDIUM,
        ScrapAttackAudio.SOUND_VOLUME_MEDIUM,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.EXPLOSION_LARGE,
        'assets.audio.' + ScrapAttackAudio.EXPLOSION_LARGE,
        ScrapAttackAudio.SOUND_VOLUME_MEDIUM,
      );
      this.addSoundPool(_loc1_);
      _loc1_ = new SoundPool();
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.ENEMY_CHAIN_GUN_ROUND,
        'assets.audio.' + ScrapAttackAudio.ENEMY_CHAIN_GUN_ROUND,
        ScrapAttackAudio.SOUND_VOLUME_LOW,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.INSANE_SAW_CACKLE,
        'assets.audio.' + ScrapAttackAudio.INSANE_SAW_CACKLE,
        ScrapAttackAudio.SOUND_VOLUME_LOW,
      );
      this.addSoundPool(_loc1_);
      _loc1_ = new LimitedPool(LimitedPool.TYPE_LEAVE_OLD_SOUND);
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.INSANE_SAW_SAW_SPINNING,
        'assets.audio.InsaneSawSawSpinning',
        ScrapAttackAudio.SOUND_VOLUME_LOW,
        true,
      );
      this.addSoundPool(_loc1_);
      _loc1_ = new SoundPool();
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.CRAZY_GUN_CACKLE,
        'assets.audio.' + ScrapAttackAudio.CRAZY_GUN_CACKLE,
        0.3,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.CRAZY_GUN_THROWING_GRENADE,
        'assets.audio.' + ScrapAttackAudio.CRAZY_GUN_THROWING_GRENADE,
        ScrapAttackAudio.SOUND_VOLUME_MEDIUM,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.JET_PACK_01,
        'assets.audio.' + ScrapAttackAudio.JET_PACK_01,
        ScrapAttackAudio.SOUND_VOLUME_MEDIUM,
        true,
      );
      this.addSoundPool(_loc1_);
      _loc1_ = new LimitedPool();
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.ENEMY_HURT,
        'assets.audio.' + ScrapAttackAudio.ENEMY_HURT,
        ScrapAttackAudio.SOUND_VOLUME_LOW,
      );
      this.addSoundPool(_loc1_);
      _loc1_ = new SoundPool();
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.TAZER_BUZZING_01,
        'assets.audio.' + ScrapAttackAudio.TAZER_BUZZING_01,
        ScrapAttackAudio.SOUND_VOLUME_HIGH,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.TAZER_BUZZING_02,
        'assets.audio.' + ScrapAttackAudio.TAZER_BUZZING_02,
        ScrapAttackAudio.SOUND_VOLUME_HIGH,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.TAZER_BUZZING_03,
        'assets.audio.' + ScrapAttackAudio.TAZER_BUZZING_03,
        ScrapAttackAudio.SOUND_VOLUME_HIGH,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.TAZER_BUZZING_04,
        'assets.audio.' + ScrapAttackAudio.TAZER_BUZZING_04,
        ScrapAttackAudio.SOUND_VOLUME_HIGH,
      );
      this.addSoundPool(_loc1_);
      _loc1_ = new LimitedPool(LimitedPool.TYPE_REPLACE_OLD_SOUND);
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.ROBO_ME_CHAIN_GUN_PREPARING,
        'assets.audio.' + ScrapAttackAudio.ROBO_ME_CHAIN_GUN_PREPARING,
        ScrapAttackAudio.SOUND_VOLUME_HIGH,
        false,
        10,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.BAZOOKA_PREPARING,
        'assets.audio.BazookaPreparing',
        ScrapAttackAudio.SOUND_VOLUME_HIGH,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.FLAMETHROWER_PREPARING,
        'assets.audio.' + ScrapAttackAudio.FLAMETHROWER_PREPARING,
        ScrapAttackAudio.SOUND_VOLUME_HIGH,
      );
      this.loadSound(
        _loc1_,
        ScrapAttackAudio.TAZER_PREPARING,
        'assets.audio.' + ScrapAttackAudio.TAZER_PREPARING,
        ScrapAttackAudio.SOUND_VOLUME_HIGH,
      );
      this.addSoundPool(_loc1_);
      this._soundFXInitialized = true;
    }
  }

  private loadSound(
    param1: SoundPool,
    param2: string,
    param3: string,
    param4 = 1,
    param5 = false,
    param6 = 0,
  ): void {
    param1.loadSound(new SoundProperties(param2, param3, param4, param5, param6));
    this._soundList.set(param2, param1);
  }

  play(param1: string, param2 = -1, param3 = -1): void {
    param2 = int(param2);
    param3 = int(param3);
    let _loc4_: PlayDelay | null = null;
    let _loc5_: SoundPool | null = null;
    if (param3 > 0) {
      _loc4_ = new PlayDelay(param3, param1, param2);
      _loc4_.addEventListener(TimerEvent.TIMER, this.handlePlayDelayTimerComplete, false, 0, false);
      _loc4_.start();
    } else {
      _loc5_ = this._soundList.get(param1) ?? null;
      if (_loc5_ != null) {
        _loc5_.play(param1, param2);
      }
    }
  }

  stop(param1: string): void {
    const _loc2_ = this._soundList.get(param1) ?? null;
    if (_loc2_ != null) {
      _loc2_.stop(param1);
    }
  }

  private handlePlayDelayTimerComplete = (param1: TimerEvent): void => {
    const _loc2_ = as(param1.target, PlayDelay)!;
    const _loc3_ = this._soundList.get(_loc2_.name!) ?? null;
    if (_loc3_ != null) {
      _loc3_.play(_loc2_.name!, _loc2_.position);
    }
  };
}
