// flash.geom.ColorTransform: each channel becomes channel × multiplier + offset (offsets −255…255).
export class ColorTransform {
  redMultiplier: number;
  greenMultiplier: number;
  blueMultiplier: number;
  alphaMultiplier: number;
  redOffset: number;
  greenOffset: number;
  blueOffset: number;
  alphaOffset: number;
  constructor(rm = 1, gm = 1, bm = 1, am = 1, ro = 0, go = 0, bo = 0, ao = 0) {
    this.redMultiplier = rm;
    this.greenMultiplier = gm;
    this.blueMultiplier = bm;
    this.alphaMultiplier = am;
    this.redOffset = ro;
    this.greenOffset = go;
    this.blueOffset = bo;
    this.alphaOffset = ao;
  }
  /** Setting it makes the colour solid: multipliers 0, offsets the colour's channels (alpha untouched). */
  get color(): number {
    return ((this.redOffset & 0xff) << 16) | ((this.greenOffset & 0xff) << 8) | (this.blueOffset & 0xff);
  }
  set color(v: number) {
    this.redMultiplier = this.greenMultiplier = this.blueMultiplier = 0;
    this.redOffset = (v >> 16) & 0xff;
    this.greenOffset = (v >> 8) & 0xff;
    this.blueOffset = v & 0xff;
  }
  /**
   * Combines `second` into this one: the result applies `second` first, then this one. Adobe's description can be
   * read the other way round; not used by the game (API census), so not settled.
   */
  concat(second: ColorTransform): void {
    this.redOffset += second.redOffset * this.redMultiplier;
    this.greenOffset += second.greenOffset * this.greenMultiplier;
    this.blueOffset += second.blueOffset * this.blueMultiplier;
    this.alphaOffset += second.alphaOffset * this.alphaMultiplier;
    this.redMultiplier *= second.redMultiplier;
    this.greenMultiplier *= second.greenMultiplier;
    this.blueMultiplier *= second.blueMultiplier;
    this.alphaMultiplier *= second.alphaMultiplier;
  }
  clone(): ColorTransform {
    return new ColorTransform(
      this.redMultiplier,
      this.greenMultiplier,
      this.blueMultiplier,
      this.alphaMultiplier,
      this.redOffset,
      this.greenOffset,
      this.blueOffset,
      this.alphaOffset,
    );
  }
  /** The 8 numbers in the timeline format's order: multipliers, then offsets. */
  toArray(): [number, number, number, number, number, number, number, number] {
    return [
      this.redMultiplier,
      this.greenMultiplier,
      this.blueMultiplier,
      this.alphaMultiplier,
      this.redOffset,
      this.greenOffset,
      this.blueOffset,
      this.alphaOffset,
    ];
  }
  isIdentity(): boolean {
    return (
      this.redMultiplier === 1 &&
      this.greenMultiplier === 1 &&
      this.blueMultiplier === 1 &&
      this.alphaMultiplier === 1 &&
      this.redOffset === 0 &&
      this.greenOffset === 0 &&
      this.blueOffset === 0 &&
      this.alphaOffset === 0
    );
  }
}
