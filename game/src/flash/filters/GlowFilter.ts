// flash.filters.GlowFilter (HUD.as uses one; the timelines place 77).
import type { Filter } from 'pixi.js';
import { FlashGlowFilter } from '../../runtime/render/effects';
import { BitmapFilter } from './BitmapFilter';

export class GlowFilter extends BitmapFilter {
  color: number;
  alpha: number;
  blurX: number;
  blurY: number;
  strength: number;
  quality: number;
  inner: boolean;
  knockout: boolean;
  constructor(
    color = 0xff0000,
    alpha = 1,
    blurX = 6,
    blurY = 6,
    strength = 2,
    quality = 1,
    inner = false,
    knockout = false,
  ) {
    super();
    this.color = color;
    this.alpha = alpha;
    this.blurX = blurX;
    this.blurY = blurY;
    this.strength = strength;
    this.quality = quality;
    this.inner = inner;
    this.knockout = knockout;
  }
  clone(): GlowFilter {
    return new GlowFilter(
      this.color,
      this.alpha,
      this.blurX,
      this.blurY,
      this.strength,
      this.quality,
      this.inner,
      this.knockout,
    );
  }
  /** @internal */
  _pixiFilter(): Filter {
    return new FlashGlowFilter({
      type: 'glow',
      color: [
        (this.color >> 16) & 0xff,
        (this.color >> 8) & 0xff,
        this.color & 0xff,
        Math.round(this.alpha * 255),
      ],
      blurX: this.blurX,
      blurY: this.blurY,
      strength: this.strength,
      passes: this.quality,
      inner: this.inner,
      knockout: this.knockout,
    });
  }
}
