// flash.display.Shape: drawing without children. Timeline shapes are Shapes made of textured quads (the
// rasterised or bitmap pieces of the asset pipeline); code-made Shapes draw with graphics.
import { Container, Sprite as PixiSprite } from 'pixi.js';
import { Rectangle } from '../geom/Rectangle';
import { DisplayObject } from './DisplayObject';
import { Graphics } from './Graphics';

export class Shape extends DisplayObject {
  private _graphics: Graphics | null = null;
  /** Bounds of the timeline quads, in local coordinates. @internal */
  _quadBounds: Rectangle | null = null;

  constructor() {
    super(new Container());
  }

  get graphics(): Graphics {
    if (!this._graphics) {
      this._graphics = new Graphics();
      this.view.addChildAt(this._graphics._view, 0);
    }
    return this._graphics;
  }

  /** Adds a textured quad (timeline shapes). @internal */
  _addQuad(sprite: PixiSprite, bounds: Rectangle): void {
    this.view.addChild(sprite);
    this._quadBounds = this._quadBounds ? this._quadBounds.union(bounds) : bounds;
  }

  /** Removes the quads (a morph shape changing ratio). @internal */
  _clearQuads(): void {
    for (const c of this.view.removeChildren()) {
      if (this._graphics && c === this._graphics._view) continue;
      c.destroy();
    }
    if (this._graphics) this.view.addChildAt(this._graphics._view, 0);
    this._quadBounds = null;
  }

  /** @internal */
  override _ownBounds(): Rectangle | null {
    const g = this._graphics ? this._graphics._bounds() : null;
    if (g && this._quadBounds) return g.union(this._quadBounds);
    return g ?? this._quadBounds;
  }
}
