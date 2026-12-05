// com.miniclip.scrapattack.sound.soundpools.RandomPool
import { int } from '../../../../../../flash/as3';
import { dateNow } from '../../../../../../flash/utils/timing';
import type { SoundPlaying } from '../SoundPlaying';
import { SoundPool } from './SoundPool';

export class RandomPool extends SoundPool {
  private _minInterval = 0;

  private _lastPlay = NaN;

  constructor(param1 = 0) {
    super();
    this._minInterval = int(param1);
    this._lastPlay = dateNow();
  }

  override play(param1: string, param2 = -1): void {
    let _loc4_: string | null = null;
    let _loc5_ = 0;
    let _loc6_ = 0;
    let _loc11_ = NaN;
    let _loc12_: SoundPlaying;
    if (this._minInterval > 0) {
      _loc11_ = dateNow();
      if (_loc11_ - this._lastPlay < this._minInterval) {
        return;
      }
      this._lastPlay = _loc11_;
    }
    let _loc3_ = 0;
    // As the original: the loop reuses param1, which ends as the last key in iteration order (trap 5: a Map's
    // insertion order here, Flash's hash order there). It only picks which playing sounds are stopped below.
    for (const key of this._soundEntities.keys()) {
      param1 = key;
      _loc3_++;
    }
    _loc4_ = null;
    _loc5_ = int(Math.floor(Math.random() * _loc3_));
    _loc6_ = 0;
    for (const _loc7_ of this._soundEntities.keys()) {
      if (_loc6_ == _loc5_) {
        _loc4_ = _loc7_;
        break;
      }
      _loc6_++;
    }
    if (_loc4_ == null) {
      return;
    }
    const _loc8_ = this.getSoundEntity(_loc4_);
    if (_loc8_ == null) {
      return;
    }
    const _loc9_ = this.getSoundsPlaying(param1);
    _loc6_ = 0;
    while (_loc6_ < _loc9_.length) {
      _loc12_ = _loc9_[_loc6_];
      _loc12_.stop();
      this.removeSoundPlaying(_loc12_);
      _loc6_++;
    }
    this.playSoundInfo(_loc8_, param2);
  }
}
