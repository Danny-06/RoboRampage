// assets.TerrainTexture01: class of a library bitmap (assets.swf). The asset library gives it its pixels when the
// SWF loads (runtime/assets.ts).
import { BitmapData } from '../../flash/display/BitmapData';
import { registerClass } from '../../runtime/registry';

export class TerrainTexture01 extends BitmapData {
  constructor(param1 = 304, param2 = 304) {
    super(param1, param2);
  }
}
registerClass('assets.TerrainTexture01', TerrainTexture01);
