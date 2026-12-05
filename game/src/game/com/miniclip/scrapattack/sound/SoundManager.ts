// com.miniclip.scrapattack.sound.SoundManager
import type { SoundPool } from './soundpools/SoundPool';

export class SoundManager {
  private _volume = 1;

  private _isPaused = false;

  private _soundPools: SoundPool[];

  constructor() {
    this._soundPools = [];
  }

  addSoundPool(param1: SoundPool): void {
    param1.setVolume(this._volume);
    this._soundPools.push(param1);
  }

  setVolume(param1: number): void {
    this._volume = param1;
    if (this._isPaused) {
      return;
    }
    let _loc2_ = 0;
    while (_loc2_ < this._soundPools.length) {
      this._soundPools[_loc2_].setVolume(this._volume);
      _loc2_++;
    }
  }

  stopAll(): void {
    let _loc1_ = 0;
    while (_loc1_ < this._soundPools.length) {
      this._soundPools[_loc1_].stopAll();
      _loc1_++;
    }
  }

  pause(param1: boolean): void {
    if (this._isPaused == param1) {
      return;
    }
    this._isPaused = param1;
    let _loc2_ = 0;
    while (_loc2_ < this._soundPools.length) {
      this._soundPools[_loc2_].pause(param1);
      _loc2_++;
    }
  }
}
