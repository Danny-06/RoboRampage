// flash.filters.BitmapFilter: the base of the filters the game uses (GlowFilter, ColorMatrixFilter).
import type { Filter } from 'pixi.js';

export abstract class BitmapFilter {
  abstract clone(): BitmapFilter;
  /** The PixiJS filter that draws it. @internal */
  abstract _pixiFilter(): Filter;
}
