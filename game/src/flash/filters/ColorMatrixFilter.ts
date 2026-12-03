// flash.filters.ColorMatrixFilter: a 4×5 matrix over straight (not premultiplied) RGBA, offsets in 0–255 units.
import { ColorMatrixFilter as PixiColorMatrixFilter, type Filter } from 'pixi.js';
import { BitmapFilter } from './BitmapFilter';

const IDENTITY = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];

export class ColorMatrixFilter extends BitmapFilter {
  private _matrix: number[];
  constructor(matrix: number[] | null = null) {
    super();
    this._matrix = ColorMatrixFilter.normal(matrix);
  }
  private static normal(m: number[] | null): number[] {
    const out = IDENTITY.slice();
    if (m) for (let i = 0; i < 20 && i < m.length; i++) out[i] = Number(m[i]) || 0;
    return out;
  }
  get matrix(): number[] {
    return this._matrix.slice();
  }
  set matrix(m: number[]) {
    this._matrix = ColorMatrixFilter.normal(m);
  }
  clone(): ColorMatrixFilter {
    return new ColorMatrixFilter(this._matrix);
  }
  /** @internal */
  _pixiFilter(): Filter {
    const f = new PixiColorMatrixFilter();
    const m = this._matrix.slice();
    for (const i of [4, 9, 14, 19]) m[i] /= 255; // PixiJS takes offsets in 0–1
    f.matrix = m as typeof f.matrix;
    return f;
  }
}
