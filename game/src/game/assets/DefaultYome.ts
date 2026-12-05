// assets.DefaultYome: class of a library bitmap (assets.swf). The asset library gives it its pixels when the SWF
// loads (runtime/assets.ts).
import { BitmapData } from '../../flash/display/BitmapData';
import { registerClass } from '../../runtime/registry';

export class DefaultYome extends BitmapData {
  constructor(param1 = 30, param2 = 30) {
    super(param1, param2);
  }
}
registerClass('assets.DefaultYome', DefaultYome);
