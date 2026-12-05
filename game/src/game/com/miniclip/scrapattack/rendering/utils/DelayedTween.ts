// com.miniclip.scrapattack.rendering.utils.DelayedTween
//
// A Tween that starts after a delay. Trap 20: Tween's constructor calls start(), which this class overrides and
// which reads `_delaySecs` and `_intervalId`; the original sets `_delaySecs` before super(...). Both are set in
// preSuper (`_intervalId` starts as NaN, a Number's default; clearTimeout of an unknown id does nothing). The delay
// is in game time (setTimeout, docs/deviations.md DV2). delayedstart is a method, not a bound field: start() runs
// before field initialisers would.
import { preSuper } from '../../../../../../flash/as3';
import { clearTimeout, setTimeout } from '../../../../../../flash/utils/timing';
import { Tween, type EaseFunction } from '../../../../../../fl/transitions/Tween';

export class DelayedTween extends Tween {
  private _delaySecs!: number;

  private _intervalId!: number;

  constructor(
    param1: object | null,
    param2: string,
    param3: EaseFunction,
    param4: number,
    param5: number,
    param6: number,
    param7 = false,
    param8 = 0,
  ) {
    preSuper(new.target, (self) => {
      self._intervalId = NaN;
      if (param7) {
        self._delaySecs = param8 * 1000;
      } else {
        self._delaySecs = param8;
      }
    });
    super(param1, param2, param3, param4, param5, param6, param7);
  }

  override start(): void {
    clearTimeout(this._intervalId);
    this._intervalId = setTimeout(() => this.delayedstart(), this._delaySecs);
  }

  override stop(): void {
    clearTimeout(this._intervalId);
    super.stop();
  }

  override fforward(): void {
    clearTimeout(this._intervalId);
    super.fforward();
  }

  private delayedstart(): void {
    clearTimeout(this._intervalId);
    super.start();
  }
}
