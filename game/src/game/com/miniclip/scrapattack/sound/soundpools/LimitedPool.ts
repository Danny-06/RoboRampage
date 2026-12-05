// com.miniclip.scrapattack.sound.soundpools.LimitedPool
import { int } from '../../../../../../flash/as3';
import { dateNow } from '../../../../../../flash/utils/timing';
import type { SoundPlaying } from '../SoundPlaying';
import { SoundPool } from './SoundPool';

export class LimitedPool extends SoundPool {
  static readonly TYPE_REPLACE_OLD_SOUND = 1;

  static readonly TYPE_LEAVE_OLD_SOUND = 2;

  private _type = 0;

  private _minInterval = 0;

  private _lastPlay = NaN;

  constructor(param1 = 1, param2 = 0) {
    super();
    this._type = int(param1);
    this._minInterval = int(param2);
    this._lastPlay = dateNow();
  }

  override play(param1: string, param2 = -1): void {
    let _loc6_ = NaN;
    let _loc7_ = 0;
    let _loc8_: SoundPlaying;
    if (this._minInterval > 0) {
      _loc6_ = dateNow();
      if (_loc6_ - this._lastPlay < this._minInterval) {
        return;
      }
      this._lastPlay = _loc6_;
    }
    const _loc3_ = this.getSoundEntity(param1);
    if (_loc3_ == null) {
      return;
    }
    const _loc4_ = this.getSoundsPlaying(param1);
    if (this._type == LimitedPool.TYPE_LEAVE_OLD_SOUND) {
      if (_loc4_.length > 0) {
        return;
      }
    } else if (this._type == LimitedPool.TYPE_REPLACE_OLD_SOUND) {
      _loc7_ = 0;
      while (_loc7_ < _loc4_.length) {
        _loc8_ = _loc4_[_loc7_];
        _loc8_.stop();
        this.removeSoundPlaying(_loc8_);
        _loc7_++;
      }
    }
    this.playSoundInfo(_loc3_, param2);
  }
}
