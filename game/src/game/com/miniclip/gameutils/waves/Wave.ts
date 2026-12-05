// com.miniclip.gameutils.waves.Wave
import { int } from '../../../../../flash/as3';
import type { WaveItem } from './WaveItem';

export class Wave {
  type = 0;

  duration = 0;

  items: WaveItem[] | null = null;

  requiredSize: number = NaN;

  constructor(param1: number, param2: number, param3: WaveItem[] | null, param4: number) {
    this.type = int(param1);
    this.duration = int(param2);
    this.items = param3;
    this.requiredSize = param4;
  }

  toString(): string {
    let _loc1_ = '[Wave - ';
    _loc1_ += 'type:' + this.type;
    _loc1_ += ', duration:' + this.duration;
    _loc1_ += ', reqSize:' + this.requiredSize;
    return _loc1_ + ']';
  }
}
