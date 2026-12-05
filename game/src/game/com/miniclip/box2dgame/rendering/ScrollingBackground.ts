// com.miniclip.box2dgame.rendering.ScrollingBackground
import { as, asClass, int, type Class } from '../../../../../flash/as3';
import { Bitmap } from '../../../../../flash/display/Bitmap';
import { BitmapData } from '../../../../../flash/display/BitmapData';
import { Sprite } from '../../../../../flash/display/Sprite';
import type { Rectangle } from '../../../../../flash/geom/Rectangle';
import { getDefinitionByName } from '../../../../../flash/utils/getDefinitionByName';
import type { RendererCamera } from './RendererCamera';

export class ScrollingBackground extends Sprite {
  private _camera: RendererCamera | null = null;

  private _depth: number = NaN;

  lockH = false;

  lockV = false;

  private _rect: Rectangle | null = null;

  constructor(param1: RendererCamera | null = null, param2 = 2) {
    super();
    this._camera = param1;
    this._depth = param2;
  }

  update(): void {
    const _loc1_ = this._camera!.position.x;
    const _loc2_ = this._camera!.position.y;
    const rect = this._rect!;
    if (!this.lockH) {
      this.x = -_loc1_ / this._depth;
      if (this.x > -rect.left) {
        this.x = -rect.left;
      }
      if (this.x < -rect.right) {
        this.x = -rect.right;
      }
    }
    if (!this.lockV) {
      this.y = -_loc2_ / this._depth;
      if (this.y > -rect.top) {
        this.y = -rect.top;
      }
      if (this.y < -rect.bottom) {
        this.y = -rect.bottom;
      }
    }
  }

  createPanels(): void {
    let indx: string;
    // As the original: declared once, so a failed lookup keeps the previous slice's class.
    let bgbmdclass: Class | null = null;
    let classname: string;
    let bmd: BitmapData;
    let bg: Bitmap;
    const first = 1;
    const last = 12;
    const ix = 0;
    let iy = 600;
    let i = int(first);
    while (i <= last) {
      indx = String(i);
      if (indx.length < 2) {
        indx = '0' + indx;
      }
      classname = 'assets.BgSlice' + indx;
      try {
        bgbmdclass = asClass(getDefinitionByName(classname));
      } catch {
        // the original ignores a missing slice
      }
      if (bgbmdclass) {
        bmd = as(new bgbmdclass(), BitmapData)!;
        iy -= bmd.height;
        bg = new Bitmap(bmd);
        bg.x = ix;
        bg.y = iy;
        this.addChild(bg);
      }
      i++;
    }
    this._rect = this.getBounds(this);
  }

  get camera(): RendererCamera | null {
    return this._camera;
  }

  set camera(param1: RendererCamera | null) {
    this._camera = param1;
  }
}
