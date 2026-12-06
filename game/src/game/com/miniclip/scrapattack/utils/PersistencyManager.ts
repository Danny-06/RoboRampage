// com.miniclip.scrapattack.utils.PersistencyManager
import { uint } from '../../../../../flash/as3';
import { SharedObject } from '../../../../../flash/net/SharedObject';

export class PersistencyManager {
  private _lso: SharedObject;

  constructor() {
    this._lso = SharedObject.getLocal('RoboRampage');
  }

  getPlayCount(): number {
    if (!this._lso.data.playCount) {
      this._lso.data.playCount = 0;
    }
    return uint(Number(this._lso.data.playCount));
  }

  setPlayCount(param1: number): number {
    param1 = uint(param1);
    this._lso.data.playCount = param1;
    return param1;
  }

  incrementPlayCount(): number {
    if (!this._lso.data.playCount) {
      this._lso.data.playCount = 0;
    }
    this._lso.data.playCount = Number(this._lso.data.playCount) + 1;
    return uint(Number(this._lso.data.playCount));
  }
}
