// com.miniclip.gameutils.waves.WaveItem
import { uint } from '../../../../../flash/as3';

/** `details` is the wave file's untyped object (`*`). */
export type WaveDetails = Record<string, unknown> | null;

export class WaveItem {
  static readonly TYPE_ACTOR = 'actor';

  static readonly TYPE_SOUND = 'sound';

  static readonly TYPE_TEXT = 'text';

  static readonly TYPE_ASSET = 'asset';

  time = 0;

  type: string | null = null;

  details: WaveDetails = null;

  required = false;

  constructor(param1: number, param2: string | null, param3: WaveDetails, param4: boolean) {
    this.time = uint(param1);
    this.type = param2;
    this.details = param3;
    this.required = param4;
  }

  toString(): string {
    return (
      '[ WaveItem - time:' +
      this.time +
      ', type:' +
      this.type +
      ', details: ' +
      (this.details === null ? 'null' : '[object Object]') +
      ', required:' +
      this.required +
      ' ]'
    );
  }
}
