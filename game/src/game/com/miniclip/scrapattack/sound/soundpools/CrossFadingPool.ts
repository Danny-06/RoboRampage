// com.miniclip.scrapattack.sound.soundpools.CrossFadingPool
//
// _activeTweens, a Dictionary keyed by SoundEntity, is a Map (setVolume iterates it; every entry is handled the
// same way, so the order does not matter). A theme's fade-out ends with its channel stopped (docs/deviations.md
// DV12); the original left it playing silently.
import { as } from '../../../../../../flash/as3';
import { Tween } from '../../../../../../fl/transitions/Tween';
import { TweenEvent } from '../../../../../../fl/transitions/TweenEvent';
import { Regular } from '../../../../../../fl/transitions/easing/Regular';
import type { SoundEntity } from '../SoundEntity';
import { SoundPlaying } from '../SoundPlaying';
import { SoundPool } from './SoundPool';

export class CrossFadingPool extends SoundPool {
  private _crossFadeTime = NaN;

  private _activeTweens: Map<SoundEntity, Tween>;

  constructor(param1 = 2) {
    super();
    this._crossFadeTime = param1;
    this._activeTweens = new Map();
  }

  override play(param1: string, param2 = -1): void {
    let _loc4_ = 0;
    let _loc5_: SoundPlaying;
    const _loc3_ = this.getSoundEntity(param1);
    if (_loc3_ == null) {
      this._cachedPlayRequests.set(param1, true);
      return;
    }
    _loc4_ = 0;
    while (_loc4_ < this._playingSounds.length) {
      _loc5_ = this._playingSounds[_loc4_];
      if (_loc5_.soundEntity.properties!.name == param1) {
        return;
      }
      _loc4_++;
    }
    _loc4_ = 0;
    while (_loc4_ < this._playingSounds.length) {
      _loc5_ = this._playingSounds[_loc4_];
      this.addTween(_loc5_, _loc5_.volume * this._volume, 0, this.handleTweenFadeOut);
      _loc4_++;
    }
    const _loc6_ = this.playSoundInfo(_loc3_, param2);
    if (_loc6_ == null) {
      return;
    }
    _loc6_.volume = 0;
    this.addTween(_loc6_, 0, _loc3_.properties!.volume * this._volume, this.handleTweenFadeIn);
  }

  private addTween(
    param1: SoundPlaying,
    param2: number,
    param3: number,
    param4: (e: TweenEvent) => void,
  ): void {
    const _loc5_ = this._activeTweens.get(param1.soundEntity) ?? null;
    if (_loc5_ != null) {
      _loc5_.stop();
      param2 = param1.volume;
    }
    const _loc6_ = new Tween(param1, 'volume', Regular.easeOut, param2, param3, this._crossFadeTime, true);
    _loc6_.addEventListener(TweenEvent.MOTION_STOP, param4, false, 0, true);
    this._activeTweens.set(param1.soundEntity, _loc6_);
  }

  private removeTween(param1: Tween): void {
    const _loc2_ = as(param1.obj, SoundPlaying)!;
    this._activeTweens.delete(_loc2_.soundEntity);
  }

  private handleTweenFadeIn = (param1: TweenEvent): void => {
    const _loc2_ = as(param1.target, Tween)!;
    _loc2_.removeEventListener(TweenEvent.MOTION_STOP, this.handleTweenFadeIn);
    this.removeTween(as(param1.target, Tween)!);
  };

  private handleTweenFadeOut = (param1: TweenEvent): void => {
    const _loc2_ = as(param1.target, Tween)!;
    _loc2_.removeEventListener(TweenEvent.MOTION_STOP, this.handleTweenFadeOut);
    const _loc3_ = as(_loc2_.obj, SoundPlaying)!;
    this.removeTween(_loc2_);
    // DV12: a theme faded down to silence has its channel stopped. The original only drops it from the list, so it
    // loops on at volume 0 and holds one of the 32 channels for good (one more at every music change). A fade cut
    // short by the next music change (addTween stops it to start a new one) leaves the sound fading on, as in the
    // original; it is stopped when that new fade ends. setVolume ends every fade at its finish, so silence there too.
    if (_loc3_.volume <= 0) _loc3_.stop();
    this.removeSoundPlaying(_loc3_);
  };

  override setVolume(param1: number): void {
    for (const _loc3_ of [...this._activeTweens.values()]) {
      (_loc3_.obj as Record<string, unknown>)[_loc3_.prop] = _loc3_.finish;
      _loc3_.stop();
    }
    super.setVolume(param1);
  }

  override stopAll(): void {
    let _loc2_: SoundPlaying;
    let _loc1_ = 0;
    while (_loc1_ < this._playingSounds.length) {
      _loc2_ = this._playingSounds[_loc1_];
      this.addTween(_loc2_, _loc2_.volume * this._volume, 0, this.handleTweenFadeOut);
      _loc1_++;
    }
  }

  override stop(_param1: string): void {
    this.stopAll();
  }
}
