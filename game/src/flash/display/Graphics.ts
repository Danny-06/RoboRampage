// flash.display.Graphics on a PixiJS Graphics: the calls the game makes (API census): beginFill, beginBitmapFill,
// endFill, lineStyle, moveTo, lineTo, drawRect, clear. drawRoundRect and drawCircle are for the page's additions
// drawn in the game (src/ui); the game itself does not call them.
//
// Flash collects the path drawn while a fill is active and fills it at endFill (or at the next beginFill or
// clear), closing each open sub-path. Lines are drawn with the line style that was active when each segment was
// drawn. Here a fill's sub-paths are filled each on its own (no even-odd holes: the game draws none), then the
// lines drawn since the last flush go on top.
import { Graphics as PixiGraphics, Matrix as PixiMatrix, type Texture } from 'pixi.js';
import { Matrix } from '../geom/Matrix';
import { Rectangle } from '../geom/Rectangle';
import { onPrepare } from '../../runtime/render/prepare';
import type { BitmapData } from './BitmapData';

interface LineStyle {
  width: number;
  color: number;
  alpha: number;
  cap: 'round' | 'butt' | 'square';
  join: 'round' | 'miter' | 'bevel';
  miterLimit: number;
}

/** Graphics with drawing not yet handed to PixiJS. The loop flushes them before each render. */
const pending = new Set<Graphics>();

/** Hands every pending drawing to PixiJS. Called before rendering (runtime/render/prepare.ts). */
export function flushAllGraphics(): void {
  for (const g of pending) g._flush();
  pending.clear();
}
onPrepare(flushAllGraphics);

type Fill =
  | { kind: 'color'; color: number; alpha: number }
  | { kind: 'bitmap'; texture: Texture; matrix: Matrix | null };

export class Graphics {
  /** @internal */
  readonly _view = new PixiGraphics();
  private fill: Fill | null = null;
  private line: LineStyle | null = null;
  private paths: number[][] = [];
  private current: number[] | null = null;
  private strokes: { pts: number[]; style: LineStyle }[] = [];
  private currentStroke: number[] | null = null;
  private penX = 0;
  private penY = 0;
  /** [minX, minY, maxX, maxY] of what is drawn, or null. */
  private box: [number, number, number, number] | null = null;

  beginFill(color: number, alpha = 1): void {
    this.flush();
    this.fill = { kind: 'color', color: color & 0xffffff, alpha };
  }

  beginBitmapFill(bitmap: BitmapData, matrix: Matrix | null = null, repeat = true, smooth = false): void {
    this.flush();
    this.fill = {
      kind: 'bitmap',
      texture: bitmap._fillTexture(repeat, smooth),
      matrix: matrix ? matrix.clone() : null,
    };
  }

  endFill(): void {
    this.flush();
    this.fill = null;
  }

  lineStyle(
    thickness = NaN,
    color = 0,
    alpha = 1,
    _pixelHinting = false,
    _scaleMode = 'normal',
    caps: string | null = null,
    joints: string | null = null,
    miterLimit = 3,
  ): void {
    this.endStroke();
    if (Number.isNaN(thickness)) {
      this.line = null;
      return;
    }
    this.line = {
      // Flash draws a 0 thickness line as a hairline: 1 pixel at any scale. Approximated as 1 pixel.
      width: Math.max(thickness, 1),
      color: color & 0xffffff,
      alpha,
      cap: caps === 'none' ? 'butt' : caps === 'square' ? 'square' : 'round',
      join: joints === 'miter' ? 'miter' : joints === 'bevel' ? 'bevel' : 'round',
      miterLimit,
    };
  }

  moveTo(x: number, y: number): void {
    this.current = null;
    this.endStroke();
    this.penX = x;
    this.penY = y;
  }

  lineTo(x: number, y: number): void {
    pending.add(this);
    if (this.fill) {
      if (!this.current) {
        this.current = [this.penX, this.penY];
        this.paths.push(this.current);
      }
      this.current.push(x, y);
    }
    if (this.line) {
      if (!this.currentStroke) {
        this.currentStroke = [this.penX, this.penY];
        this.strokes.push({ pts: this.currentStroke, style: this.line });
      }
      this.currentStroke.push(x, y);
    }
    this.grow(this.penX, this.penY);
    this.grow(x, y);
    this.penX = x;
    this.penY = y;
  }

  drawRect(x: number, y: number, width: number, height: number): void {
    this.moveTo(x, y);
    this.lineTo(x + width, y);
    this.lineTo(x + width, y + height);
    this.lineTo(x, y + height);
    this.lineTo(x, y);
    this.current = null;
    this.endStroke();
  }

  /**
   * A rectangle with rounded corners (Flash: `ellipseWidth` and `ellipseHeight` are the corner ellipse's size).
   * Not used by the game; the page's in-game additions draw with it (src/ui). The corners are drawn as short lines.
   */
  drawRoundRect(
    x: number,
    y: number,
    width: number,
    height: number,
    ellipseWidth: number,
    ellipseHeight = NaN,
  ): void {
    const rx = Math.min(Math.abs(width) / 2, Math.max(0, ellipseWidth / 2));
    const ry = Math.min(
      Math.abs(height) / 2,
      Math.max(0, (Number.isNaN(ellipseHeight) ? ellipseWidth : ellipseHeight) / 2),
    );
    if (rx === 0 || ry === 0) return this.drawRect(x, y, width, height);
    const corners: [number, number, number][] = [
      [x + width - rx, y + ry, -Math.PI / 2],
      [x + width - rx, y + height - ry, 0],
      [x + rx, y + height - ry, Math.PI / 2],
      [x + rx, y + ry, Math.PI],
    ];
    const steps = 6;
    this.moveTo(x + rx, y);
    for (const [cx, cy, start] of corners) {
      for (let i = 0; i <= steps; i++) {
        const a = start + (i / steps) * (Math.PI / 2);
        this.lineTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
      }
    }
    this.lineTo(x + rx, y);
    this.current = null;
    this.endStroke();
  }

  /** A circle, drawn as short lines. Not used by the game; the page's in-game additions draw with it (src/ui). */
  drawCircle(x: number, y: number, radius: number): void {
    const steps = Math.max(12, Math.ceil(radius * 1.5));
    this.moveTo(x + radius, y);
    for (let i = 1; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      this.lineTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
    }
    this.current = null;
    this.endStroke();
  }

  clear(): void {
    this._view.clear();
    this.fill = null;
    this.line = null;
    this.paths = [];
    this.current = null;
    this.strokes = [];
    this.currentStroke = null;
    this.penX = this.penY = 0;
    this.box = null;
  }

  /** Bounds of everything drawn, in local coordinates (lines widened by half their width). @internal */
  _bounds(): Rectangle | null {
    this.flush();
    const b = this.box;
    return b ? new Rectangle(b[0], b[1], b[2] - b[0], b[3] - b[1]) : null;
  }

  private grow(x: number, y: number): void {
    const pad = this.line ? this.line.width / 2 : 0;
    const b = this.box;
    if (!b) this.box = [x - pad, y - pad, x + pad, y + pad];
    else {
      b[0] = Math.min(b[0], x - pad);
      b[1] = Math.min(b[1], y - pad);
      b[2] = Math.max(b[2], x + pad);
      b[3] = Math.max(b[3], y + pad);
    }
  }

  private endStroke(): void {
    this.currentStroke = null;
  }

  /** Draws the collected fill path and lines. */
  private flush(): void {
    const g = this._view;
    if (this.fill && this.paths.length) {
      for (const p of this.paths) {
        if (p.length < 6) continue;
        g.poly(p, true);
      }
      const f = this.fill;
      if (f.kind === 'color') g.fill({ color: f.color, alpha: f.alpha });
      else {
        const m = f.matrix;
        g.fill({
          texture: f.texture,
          textureSpace: 'global',
          matrix: m ? new PixiMatrix(m.a, m.b, m.c, m.d, m.tx, m.ty) : undefined,
        });
      }
    }
    for (const s of this.strokes) {
      if (s.pts.length < 4) continue;
      g.moveTo(s.pts[0], s.pts[1]);
      for (let i = 2; i < s.pts.length; i += 2) g.lineTo(s.pts[i], s.pts[i + 1]);
      g.stroke({
        width: s.style.width,
        color: s.style.color,
        alpha: s.style.alpha,
        cap: s.style.cap,
        join: s.style.join,
        miterLimit: s.style.miterLimit,
      });
    }
    this.paths = [];
    this.current = null;
    this.strokes = [];
    this.currentStroke = null;
  }

  /** Draws what is pending (called before a render). @internal */
  _flush(): void {
    this.flush();
  }
}
