// com.miniclip.scrapattack.sound.soundpools.SoundPool
//
// The two Dictionaries are keyed by sound name: Maps here (insertion order; RandomPool iterates one, trap 5).
import { as } from '../../../../../../flash/as3';
import type { ErrorEvent } from '../../../../../../flash/events/ErrorEvent';
import { ErrorEvent as ErrorEventClass } from '../../../../../../flash/events/ErrorEvent';
import { Event } from '../../../../../../flash/events/Event';
import { SoundTransform } from '../../../../../../flash/media/SoundTransform';
import type { SoundEntity } from '../SoundEntity';
import { SoundLoader } from '../SoundLoader';
import { SoundPlaying } from '../SoundPlaying';
import type { SoundProperties } from '../SoundProperties';

export class SoundPool {
  protected _soundEntities: Map<string, SoundEntity>;

  protected _playingSounds: SoundPlaying[];

  protected _cachedPlayRequests: Map<string, boolean | null>;

  protected _volume = 1;

  protected _isPaused = false;

  private _unpausedVolume = NaN;

  constructor() {
    this._soundEntities = new Map();
    this._playingSounds = [];
    this._cachedPlayRequests = new Map();
  }

  loadSound(param1: SoundProperties): void {
    const _loc2_ = new SoundLoader(param1);
    _loc2_.addEventListener(Event.COMPLETE, this.handleSoundLoaded, false, 0, true);
    _loc2_.addEventListener(ErrorEventClass.ERROR, this.handleSoundLoadError, false, 0, true);
    _loc2_.load();
  }

  protected addSoundEntity(param1: SoundEntity): void {
    this._soundEntities.set(param1.properties!.name!, param1);
  }

  getSoundEntity(param1: string): SoundEntity | null {
    return this._soundEntities.get(param1) ?? null;
  }

  play(param1: string, param2 = -1): void {
    const _loc3_ = this.getSoundEntity(param1);
    if (_loc3_ == null) {
      this._cachedPlayRequests.set(param1, true);
      return;
    }
    this.playSoundInfo(_loc3_, param2);
  }

  stop(param1: string): void {
    let _loc4_: SoundPlaying;
    const _loc2_ = this._playingSounds.concat();
    let _loc3_ = 0;
    while (_loc3_ < _loc2_.length) {
      _loc4_ = _loc2_[_loc3_];
      if (_loc4_.soundEntity.properties!.name == param1) {
        _loc4_.stop();
        this.removeSoundPlaying(_loc4_);
      }
      _loc3_++;
    }
  }

  protected playSoundInfo(param1: SoundEntity, param2 = -1): SoundPlaying | null {
    const _loc3_ = new SoundTransform(param1.properties!.volume * this._volume);
    param2 = param2 == -1 ? param1.properties!.position : param2;
    const _loc4_ = param1.sound.play(param2, param1.properties!.loop ? 16777215 : 0, _loc3_);
    if (_loc4_ == null) {
      return null;
    }
    const _loc5_ = new SoundPlaying(param1, _loc4_);
    this.addSoundPlaying(_loc5_);
    return _loc5_;
  }

  private handleSoundLoaded = (param1: Event): void => {
    const _loc2_ = as(param1.target, SoundLoader)!;
    _loc2_.removeEventListener(Event.COMPLETE, this.handleSoundLoaded);
    this.addSoundEntity(_loc2_.soundEntity!);
    const _loc3_ = _loc2_.properties.name!;
    if (this._cachedPlayRequests.get(_loc3_) == true) {
      this.play(_loc3_);
      this._cachedPlayRequests.set(_loc3_, null);
      this._cachedPlayRequests.delete(_loc3_);
    }
  };

  private handleSoundLoadError = (param1: ErrorEvent): void => {
    const _loc2_ = as(param1.currentTarget, SoundLoader)!;
    const _loc3_ = _loc2_.properties.name!;
    if (this._cachedPlayRequests.get(_loc3_) == true) {
      this._cachedPlayRequests.set(_loc3_, null);
      this._cachedPlayRequests.delete(_loc3_);
    }
  };

  private handleSoundPlayingComplete = (param1: Event): void => {
    const _loc2_ = as(param1.target, SoundPlaying)!;
    this.removeSoundPlaying(_loc2_);
  };

  setVolume(param1: number): void {
    let _loc3_: SoundPlaying;
    this._volume = param1;
    let _loc2_ = 0;
    while (_loc2_ < this._playingSounds.length) {
      _loc3_ = this._playingSounds[_loc2_];
      _loc3_.volume = _loc3_.soundEntity.properties!.volume * param1;
      _loc2_++;
    }
  }

  pause(param1: boolean): void {
    if (this._isPaused == param1) {
      return;
    }
    this._isPaused = param1;
    if (param1) {
      this._unpausedVolume = this._volume;
      this.setVolume(0);
    } else {
      this.setVolume(this._unpausedVolume);
    }
  }

  stopAll(): void {
    let _loc3_: SoundPlaying;
    const _loc1_ = this._playingSounds.concat();
    let _loc2_ = 0;
    while (_loc2_ < _loc1_.length) {
      _loc3_ = _loc1_[_loc2_];
      _loc3_.stop();
      this.removeSoundPlaying(_loc3_);
      _loc2_++;
    }
  }

  protected getSoundsPlaying(param1: string): SoundPlaying[] {
    let _loc4_: SoundPlaying;
    const _loc2_: SoundPlaying[] = [];
    let _loc3_ = 0;
    while (_loc3_ < this._playingSounds.length) {
      _loc4_ = this._playingSounds[_loc3_];
      if (_loc4_.soundEntity.properties!.name == param1) {
        _loc2_.push(_loc4_);
      }
      _loc3_++;
    }
    return _loc2_;
  }

  protected addSoundPlaying(param1: SoundPlaying): void {
    param1.addEventListener(Event.COMPLETE, this.handleSoundPlayingComplete, false, 0, true);
    this._playingSounds.push(param1);
  }

  protected removeSoundPlaying(param1: SoundPlaying): boolean {
    let _loc3_: SoundPlaying;
    let _loc2_ = 0;
    while (_loc2_ < this._playingSounds.length) {
      _loc3_ = this._playingSounds[_loc2_];
      if (_loc3_ == param1) {
        param1.removeEventListener(Event.COMPLETE, this.handleSoundPlayingComplete);
        this._playingSounds.splice(_loc2_, 1);
        return true;
      }
      _loc2_++;
    }
    return false;
  }
}
