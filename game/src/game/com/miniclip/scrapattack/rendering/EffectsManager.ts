// com.miniclip.scrapattack.rendering.EffectsManager
//
// `new Date().getTime()` is dateNow() (DV2). _frameTimer is declared and never used, as in the original.
import { int } from '../../../../../flash/as3';
import type { TimerEvent } from '../../../../../flash/events/TimerEvent';
import type { Timer } from '../../../../../flash/utils/Timer';
import { dateNow } from '../../../../../flash/utils/timing';
import { EmitterManager } from '../particles/core/EmitterManager';
import { Shaker } from '../utils/Shaker';

export class EffectsManager {
  private readonly EFFECTS_DISABLE_FPS = 40;

  private _shaker: Shaker;

  private _emitterManager: EmitterManager;

  private _frameCount = 0;

  private _frameTimer: Timer | null = null;

  private _latestTS: number = dateNow();

  private _averageFPS = 100;

  constructor() {
    this._shaker = new Shaker();
    this._emitterManager = new EmitterManager();
    this._emitterManager.enabled = true;
  }

  update(): void {
    this._emitterManager.update();
    ++this._frameCount;
    if (this._frameCount > 60) {
      this.handleFPSTimerEvent();
    }
  }

  get shaker(): Shaker {
    return this._shaker;
  }

  get emitterManager(): EmitterManager {
    return this._emitterManager;
  }

  private handleFPSTimerEvent(_param1: TimerEvent | null = null): void {
    const _loc2_ = dateNow();
    const _loc3_ = _loc2_ - this._latestTS;
    const _loc4_ = int(Math.round((1000 / _loc3_) * this._frameCount));
    if (_loc4_ > 0) {
      this._averageFPS += (_loc4_ - this._averageFPS) * 0.25;
      if (this._emitterManager.enabled && this._averageFPS < this.EFFECTS_DISABLE_FPS) {
        this._emitterManager.enabled = false;
      }
    }
    this._frameCount = 0;
    this._latestTS = _loc2_;
  }
}
