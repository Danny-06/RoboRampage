// flash.display.MorphShape: a timeline morph, drawn with the quads rasterised for the ratio it is placed at.
import type { Rectangle } from '../geom/Rectangle';
import type { Sprite as PixiSprite } from 'pixi.js';
import { Shape } from './Shape';

export interface MorphSource {
  /** The quads for a ratio, as sprites with their local bounds. Throws for a ratio the pipeline did not rasterise. */
  morphQuads(charId: number, ratio: number): { sprite: PixiSprite; bounds: Rectangle }[];
}

export class MorphShape extends Shape {
  private _ratio = -1;
  constructor(
    private readonly source: MorphSource,
    readonly charId: number,
  ) {
    super();
    this._setRatio(0);
  }
  /** @internal */
  _setRatio(r: number): void {
    if (r === this._ratio) return;
    const quads = this.source.morphQuads(this.charId, r);
    this._clearQuads();
    for (const q of quads) this._addQuad(q.sprite, q.bounds);
    this._ratio = r;
    // A mask layer masks with its quad (flashMask.ts): the parent's mask group takes the new one.
    if (this._clipDepth > 0) this._parent?._syncViews();
  }
}
