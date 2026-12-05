// com.miniclip.scrapattack.utils.Pulse
import type { Oscillation } from './Oscillation';

export class Pulse implements Oscillation {
  v0: number;

  v1: number;

  t1: number;

  t2: number;

  t3: number;

  t4: number;

  constructor(
    param1: number,
    param2: number,
    param3: number,
    param4: number,
    param5: number,
    param6: number,
  ) {
    this.v0 = param1;
    this.v1 = param2;
    this.t1 = param3;
    this.t2 = param4;
    this.t3 = param5;
    this.t4 = param6;
  }

  getValue(param1: number): number {
    param1 %= this.t4;
    let _loc2_ = 0;
    if (param1 > this.t1 && param1 <= this.t2) {
      _loc2_ = (param1 - this.t1) / (this.t2 - this.t1);
    }
    if (param1 > this.t2 && param1 <= this.t3) {
      _loc2_ = 1;
    }
    if (param1 > this.t3 && param1 <= this.t4) {
      _loc2_ = 1 - (param1 - this.t3) / (this.t4 - this.t3);
    }
    return (this.v1 - this.v0) * _loc2_ + this.v0;
  }
}
