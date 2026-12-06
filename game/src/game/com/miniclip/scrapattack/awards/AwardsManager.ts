// com.miniclip.scrapattack.awards.AwardsManager
//
// The portal's award service is the local stand-in (services/MiniclipGameManager.ts). Like the game's offline
// MiniclipServices it answers SUCCESS without data, which this class ignores. The Dictionaries keyed by award id
// are Maps, and the Vector.<uint> an array, so what goes in it passes through uint().
import { uint } from '../../../../../flash/as3';
import type { World } from '../../box2dgame/World';
import { GameEvent } from '../../box2dgame/events/GameEvent';
import { MiniclipGameManager } from '../../../../../services/MiniclipGameManager';
import { AwardsEvent } from '../../../../../services/events';
import { ScrapAttackAudio } from '../sound/ScrapAttackAudio';

export class AwardsManager {
  static readonly AWARD_BAZOOKA_ON_MAX = 527;

  static readonly AWARD_BIG_WRECKAGE = 528;

  static readonly AWARD_BULLET_DODGER = 529;

  static readonly AWARD_CLOSE_CALL = 530;

  static readonly AWARD_FLAMETHROWER_ON_MAX = 531;

  static readonly AWARD_HUGE_KILL = 532;

  static readonly AWARD_MINIGUN_ON_MAX = 533;

  static readonly AWARD_ROBOCITY = 534;

  static readonly AWARD_SPACE = 535;

  static readonly AWARD_STRATOSPHERE = 536;

  static readonly AWARD_TAZER_ON_MAX = 537;

  static readonly AWARD_TRIPLE_KILL = 538;

  private _awardsAlreadyAchieved: number[];

  private _awardGivenSounds: Map<number, string>;

  private _awardNotGivenSounds: Map<number, string>;

  private _world: World | null;

  private _lastAwardId = 0;

  constructor(param1: World | null) {
    if (!param1) {
      // eslint-disable-next-line @typescript-eslint/only-throw-error -- the original throws a String
      throw 'ERROR! AwardsManager constructed with null world';
    }
    this._world = param1;
    this._awardsAlreadyAchieved = [];
    this._awardGivenSounds = new Map();
    this._awardNotGivenSounds = new Map();
    if (Boolean(MiniclipGameManager) && Boolean(MiniclipGameManager.ready)) {
      MiniclipGameManager.services.addEventListener(
        AwardsEvent.SUCCESS,
        this.handleAwardsResponse,
        false,
        0,
        true,
      );
      MiniclipGameManager.services.addEventListener(
        AwardsEvent.FAIL,
        this.handleAwardsResponse,
        false,
        0,
        true,
      );
      MiniclipGameManager.services.addEventListener(
        AwardsEvent.ERROR,
        this.handleAwardsResponse,
        false,
        0,
        true,
      );
    }
    const given = this._awardGivenSounds;
    given.set(AwardsManager.AWARD_BAZOOKA_ON_MAX, ScrapAttackAudio.VOICE_NEW_AWARD_BAZOOKA_ON_MAX);
    given.set(AwardsManager.AWARD_BIG_WRECKAGE, ScrapAttackAudio.VOICE_NEW_AWARD_BIG_WRECKAGE);
    given.set(AwardsManager.AWARD_BULLET_DODGER, ScrapAttackAudio.VOICE_NEW_AWARD_BULLET_DODGER);
    given.set(AwardsManager.AWARD_CLOSE_CALL, ScrapAttackAudio.VOICE_NEW_AWARD_CLOSE_CALL);
    given.set(AwardsManager.AWARD_FLAMETHROWER_ON_MAX, ScrapAttackAudio.VOICE_NEW_AWARD_FLAMETHROWER_ON_MAX);
    given.set(AwardsManager.AWARD_HUGE_KILL, ScrapAttackAudio.VOICE_NEW_AWARD_HUGE_KILL);
    given.set(AwardsManager.AWARD_MINIGUN_ON_MAX, ScrapAttackAudio.VOICE_NEW_AWARD_MINIGUN_ON_MAX);
    given.set(AwardsManager.AWARD_ROBOCITY, ScrapAttackAudio.VOICE_NEW_AWARD_ROBOCITY);
    given.set(AwardsManager.AWARD_SPACE, ScrapAttackAudio.VOICE_NEW_AWARD_SPACE);
    given.set(AwardsManager.AWARD_STRATOSPHERE, ScrapAttackAudio.VOICE_NEW_AWARD_STRATOSPHERE);
    given.set(AwardsManager.AWARD_TAZER_ON_MAX, ScrapAttackAudio.VOICE_NEW_AWARD_TAZER_ON_MAX);
    given.set(AwardsManager.AWARD_TRIPLE_KILL, ScrapAttackAudio.VOICE_NEW_AWARD_TRIPLE_KILL);
    const notGiven = this._awardNotGivenSounds;
    notGiven.set(AwardsManager.AWARD_BAZOOKA_ON_MAX, ScrapAttackAudio.VOICE_BAZOOKA_ON_MAX);
    notGiven.set(AwardsManager.AWARD_FLAMETHROWER_ON_MAX, ScrapAttackAudio.VOICE_FLAMETHROWER_ON_MAX);
    notGiven.set(AwardsManager.AWARD_MINIGUN_ON_MAX, ScrapAttackAudio.VOICE_MINIGUN_ON_MAX);
    notGiven.set(AwardsManager.AWARD_TAZER_ON_MAX, ScrapAttackAudio.VOICE_TAZER_ON_MAX);
  }

  destroy(): void {
    if (Boolean(MiniclipGameManager) && Boolean(MiniclipGameManager.ready)) {
      MiniclipGameManager.services.removeEventListener(AwardsEvent.SUCCESS, this.handleAwardsResponse);
      MiniclipGameManager.services.removeEventListener(AwardsEvent.FAIL, this.handleAwardsResponse);
      MiniclipGameManager.services.removeEventListener(AwardsEvent.ERROR, this.handleAwardsResponse);
    }
    this._world = null;
    this._awardsAlreadyAchieved = [];
    this._awardGivenSounds = new Map();
    this._awardNotGivenSounds = new Map();
  }

  getSoundForAwardGiven(param1: number): string {
    param1 = uint(param1);
    if (this._awardGivenSounds.get(param1)) {
      return this._awardGivenSounds.get(param1)!;
    }
    return '';
  }

  getSoundForAwardNotGiven(param1: number): string {
    param1 = uint(param1);
    if (this._awardNotGivenSounds.get(param1)) {
      return this._awardNotGivenSounds.get(param1)!;
    }
    return '';
  }

  giveAward(param1: number): void {
    param1 = uint(param1);
    this._lastAwardId = param1;
    if (this._awardsAlreadyAchieved.indexOf(param1) == -1) {
      this._awardsAlreadyAchieved.push(param1);
      MiniclipGameManager.services.giveAward(param1);
    } else {
      this._world!.dispatchEvent(new GameEvent(GameEvent.AWARD_NOT_GIVEN, this._lastAwardId));
    }
  }

  private handleAwardsResponse = (param1: AwardsEvent): void => {
    let _loc2_: { id?: unknown } | null = null;
    if (param1.type == AwardsEvent.SUCCESS) {
      _loc2_ = param1.data as { id?: unknown } | null;
      if (_loc2_) {
        this._awardsAlreadyAchieved.push(uint(Number(_loc2_.id)));
        this._world!.dispatchEvent(new GameEvent(GameEvent.AWARD_GIVEN, Number(_loc2_.id)));
      }
    } else if (param1.type == AwardsEvent.FAIL) {
      this._world!.dispatchEvent(new GameEvent(GameEvent.AWARD_NOT_GIVEN, this._lastAwardId));
    } else {
      this._world!.dispatchEvent(new GameEvent(GameEvent.AWARD_NOT_GIVEN, this._lastAwardId));
    }
  };
}
