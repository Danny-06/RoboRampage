// flash.display.Bitmap: shows a BitmapData. Changes to the BitmapData's pixels show at the next render.
//
// pixelSnapping: Flash's "always" and "auto" snap the bitmap to whole screen pixels ("auto" only while it is not
// rotated, skewed or scaled). Here both turn on PixiJS's roundPixels, which rounds the corners' positions whatever
// the transform: the same for the unrotated, unscaled bitmaps the game snaps.
import { Container, Sprite as PixiSprite } from 'pixi.js';
import { Rectangle } from '../geom/Rectangle';
import type { BitmapData } from './BitmapData';
import { DisplayObject } from './DisplayObject';

export class Bitmap extends DisplayObject {
  private _data: BitmapData | null = null;
  private _smoothing: boolean;
  private _snapping: string;
  private readonly _sprite = new PixiSprite();

  constructor(bitmapData: BitmapData | null = null, pixelSnapping = 'auto', smoothing = false) {
    super(new Container());
    this._snapping = pixelSnapping;
    this._smoothing = smoothing;
    this.view.addChild(this._sprite);
    this.bitmapData = bitmapData;
  }

  get bitmapData(): BitmapData | null {
    return this._data;
  }
  set bitmapData(b: BitmapData | null) {
    this._data = b;
    this._update();
  }
  get smoothing(): boolean {
    return this._smoothing;
  }
  set smoothing(v: boolean) {
    this._smoothing = v;
    this._update();
  }
  get pixelSnapping(): string {
    return this._snapping;
  }
  set pixelSnapping(v: string) {
    this._snapping = v;
    this._update();
  }

  private _update(): void {
    const s = this._sprite;
    s.roundPixels = this._snapping !== 'never';
    if (this._data) {
      s.texture = this._data._texture(this._smoothing);
      s.visible = true;
    } else {
      s.visible = false;
    }
  }

  /** @internal */
  override _ownBounds(): Rectangle | null {
    const b = this._data;
    return b ? new Rectangle(0, 0, b.width, b.height) : null;
  }
}
