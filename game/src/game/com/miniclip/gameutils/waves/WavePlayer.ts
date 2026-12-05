// com.miniclip.gameutils.waves.WavePlayer
import { int, uint } from '../../../../../flash/as3';
import { EventDispatcher } from '../../../../../flash/events/EventDispatcher';
import { TimerEvent } from '../../../../../flash/events/TimerEvent';
import { Timer } from '../../../../../flash/utils/Timer';
import type { Wave } from './Wave';
import type { WaveItem } from './WaveItem';
import { WavePlayerEvent } from './WavePlayerEvent';
import { WaveTypes } from './WaveTypes';

export class WavePlayer extends EventDispatcher {
  private _waves: Wave[];

  private _currentWave: Wave | null = null;

  private _waveIndx = 0;

  private _tmr: Timer;

  private _step = 0;

  private _elapsedTime = 0;

  private _indx = 0;

  constructor(param1: Wave[], param2 = 500, param3 = 0) {
    super();
    this._waves = param1;
    this._step = int(param2);
    this._tmr = new Timer(this._step, 0);
    this._tmr.addEventListener(TimerEvent.TIMER, this.handleTimer);
    this._waveIndx = uint(param3);
  }

  addWave(param1: Wave): Wave {
    this._waves.push(param1);
    return param1;
  }

  start(): void {
    this.startWave(this._waveIndx);
  }

  pause(): void {
    if (this._tmr) {
      this._tmr.stop();
    }
  }

  resume(): void {
    if (this._tmr) {
      this._tmr.start();
    }
  }

  startWave(param1: number): void {
    this._elapsedTime = 0;
    this._waveIndx = uint(param1);
    // A Vector read past the end throws RangeError in Flash.
    if (param1 >= this._waves.length)
      throw new RangeError(`Index ${param1} is out of range ${this._waves.length}.`);
    this._currentWave = this._waves[param1];
    this._indx = 0;
    this._tmr.start();
  }

  nextWave(): void {
    this._waveIndx = uint(this._waveIndx + 1);
    if (this._waveIndx < this._waves.length) {
      this.startWave(this._waveIndx);
    }
  }

  private checkList(): void {
    if (this._indx >= this._currentWave!.items!.length) {
      return;
    }
    const _loc1_: WaveItem = this._currentWave!.items![this._indx];
    if (this._elapsedTime >= _loc1_.time) {
      this.dispatchEvent(new WavePlayerEvent(WavePlayerEvent.SPAWN, _loc1_));
      this._indx = uint(this._indx + 1);
      this.checkList();
    }
  }

  private handleTimer = (_param1: TimerEvent): void => {
    this.checkList();
    this._elapsedTime = int(this._elapsedTime + this._step);
    let _loc2_ = false;
    _loc2_ =
      (this._currentWave!.type == WaveTypes.TIMED && this._elapsedTime > this._currentWave!.duration) ||
      this._currentWave!.type == WaveTypes.SKIP;
    if (_loc2_) {
      this.pause();
      this.dispatchEvent(new WavePlayerEvent(WavePlayerEvent.WAVE_FINISHED));
    }
  };

  get currentWave(): Wave | null {
    return this._currentWave;
  }

  get lastWave(): Wave {
    return this._waves[this._waves.length - 1];
  }
}
