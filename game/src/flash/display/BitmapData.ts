// flash.display.BitmapData: the calls the game makes (API census): the constructor, width, height, rect,
// transparent, fillRect, copyPixels, draw, applyFilter (ColorMatrixFilter), clone, dispose.
//
// The pixels live in a 2D canvas, so fills and copies replace pixels exactly as Flash does (the GPU's blending
// cannot overwrite). PixiJS shows the canvas as a texture and uploads it again after each change. draw() of a
// display object renders it with PixiJS into a render texture and reads the pixels back.
//
// Assumptions (Flash's reference does not say): rectangles and points are truncated to whole pixels like an
// ActionScript int; draw() leaves out the source's own visibility and keeps its filters.
import { CanvasSource, Matrix as PixiMatrix, RenderTexture, Texture } from 'pixi.js';
import { AS3Object } from '../as3';
import { ArgumentError } from '../errors';
import type { BitmapFilter } from '../filters/BitmapFilter';
import { ColorMatrixFilter } from '../filters/ColorMatrixFilter';
import type { ColorTransform } from '../geom/ColorTransform';
import type { Matrix } from '../geom/Matrix';
import type { Point } from '../geom/Point';
import { Rectangle } from '../geom/Rectangle';
import { initLinkedAsset, linkedAssetSize } from '../../runtime/registry';
import { prepareForRender } from '../../runtime/render/prepare';
import { renderer } from '../../runtime/render/renderer';
import { stub } from '../../runtime/stub';
import type { DisplayObject } from './DisplayObject';

type Canvas2D = HTMLCanvasElement | OffscreenCanvas;
type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

interface Layer {
  canvas: Canvas2D;
  ctx: Ctx2D;
}

function makeCanvas(w: number, h: number): Layer {
  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx) return { canvas, ctx };
  }
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('2D canvas not available');
  return { canvas, ctx };
}

const invalid = () => new ArgumentError('Error #2015: Invalid BitmapData.');

/** A rectangle in whole pixels, clipped to w×h; null when nothing is left. */
function clip(x: number, y: number, w: number, h: number, maxW: number, maxH: number) {
  const x0 = Math.max(0, Math.trunc(x));
  const y0 = Math.max(0, Math.trunc(y));
  const x1 = Math.min(maxW, Math.trunc(x) + Math.trunc(w));
  const y1 = Math.min(maxH, Math.trunc(y) + Math.trunc(h));
  return x1 > x0 && y1 > y0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}

export class BitmapData extends AS3Object {
  private _w: number;
  private _h: number;
  private _transparent: boolean;
  private _canvas: Canvas2D | null;
  private _ctx: Ctx2D | null;
  /** PixiJS sources over the canvas, one per sampling (smooth, repeat). */
  private _sources = new Map<string, CanvasSource>();
  private _textures = new Map<string, Texture>();

  constructor(width: number, height: number, transparent = true, fillColor = 0xffffffff) {
    super();
    // An embedded bitmap's class is made at the library image's size; the arguments are ignored (runtime/registry).
    const linked = linkedAssetSize(new.target, BitmapData);
    const w = linked ? linked.w : Math.trunc(width);
    const h = linked ? linked.h : Math.trunc(height);
    if (!(w > 0 && h > 0)) throw invalid();
    this._w = w;
    this._h = h;
    this._transparent = transparent;
    const { canvas, ctx } = makeCanvas(w, h);
    this._canvas = canvas;
    this._ctx = ctx;
    this._fill(0, 0, w, h, fillColor >>> 0);
    initLinkedAsset(this, new.target, BitmapData); // an embedded bitmap's class: its pixels
  }

  get width(): number {
    this._live();
    return this._w;
  }
  get height(): number {
    this._live();
    return this._h;
  }
  get rect(): Rectangle {
    this._live();
    return new Rectangle(0, 0, this._w, this._h);
  }
  get transparent(): boolean {
    this._live();
    return this._transparent;
  }

  /** Sets every pixel of the rectangle to the colour (ARGB), replacing what was there. */
  fillRect(rect: Rectangle, color: number): void {
    this._live();
    this._fill(rect.x, rect.y, rect.width, rect.height, color >>> 0);
    this._changed();
  }

  copyPixels(
    source: BitmapData,
    sourceRect: Rectangle,
    destPoint: Point,
    alphaBitmapData: BitmapData | null = null,
    _alphaPoint: Point | null = null,
    mergeAlpha = false,
  ): void {
    this._live();
    const src = source._live();
    if (alphaBitmapData) stub('BitmapData.copyPixels(alphaBitmapData)');
    // The part of the source rectangle inside the source, then the part of that inside this bitmap.
    const s = clip(sourceRect.x, sourceRect.y, sourceRect.width, sourceRect.height, source._w, source._h);
    if (!s) return;
    const dx = Math.trunc(destPoint.x) + (s.x - Math.trunc(sourceRect.x));
    const dy = Math.trunc(destPoint.y) + (s.y - Math.trunc(sourceRect.y));
    const d = clip(dx, dy, s.w, s.h, this._w, this._h);
    if (!d) return;
    const sx = s.x + (d.x - dx);
    const sy = s.y + (d.y - dy);
    const ctx = this._ctx!;
    // Copying from itself: take the pixels first, as clearing the destination may clear the source.
    const from: Canvas2D = source === this ? this._snapshot(sx, sy, d.w, d.h) : src;
    const fx = source === this ? 0 : sx;
    const fy = source === this ? 0 : sy;
    if (!mergeAlpha || !source._transparent) ctx.clearRect(d.x, d.y, d.w, d.h);
    ctx.drawImage(from, fx, fy, d.w, d.h, d.x, d.y, d.w, d.h);
    this._changed();
  }

  /** Draws a display object or bitmap over this bitmap's pixels, transformed by `matrix`. */
  draw(
    source: DisplayObject | BitmapData,
    matrix: Matrix | null = null,
    colorTransform: ColorTransform | null = null,
    blendMode: string | null = null,
    clipRect: Rectangle | null = null,
    smoothing = false,
  ): void {
    this._live();
    if (blendMode && blendMode !== 'normal') stub(`BitmapData.draw(blendMode ${blendMode})`);
    const layer =
      source instanceof BitmapData
        ? this._layerFromBitmap(source, matrix, smoothing)
        : this._layerFromObject(source, matrix);
    if (colorTransform && !colorTransform.isIdentity()) {
      const img = layer.ctx.getImageData(0, 0, this._w, this._h);
      applyColorTransform(img.data, colorTransform);
      layer.ctx.putImageData(img, 0, 0);
    }
    const ctx = this._ctx!;
    ctx.save();
    if (clipRect) {
      const c = clip(clipRect.x, clipRect.y, clipRect.width, clipRect.height, this._w, this._h);
      if (!c) {
        ctx.restore();
        return;
      }
      ctx.beginPath();
      ctx.rect(c.x, c.y, c.w, c.h);
      ctx.clip();
    }
    ctx.drawImage(layer.canvas, 0, 0);
    ctx.restore();
    this._changed();
  }

  /** Applies a filter to a rectangle of `source` and writes the result at `destPoint`. ColorMatrixFilter only. */
  applyFilter(source: BitmapData, sourceRect: Rectangle, destPoint: Point, filter: BitmapFilter): void {
    this._live();
    source._live();
    if (!(filter instanceof ColorMatrixFilter)) {
      stub('BitmapData.applyFilter(filters other than ColorMatrixFilter)');
      return;
    }
    const s = clip(sourceRect.x, sourceRect.y, sourceRect.width, sourceRect.height, source._w, source._h);
    if (!s) return;
    const dx = Math.trunc(destPoint.x);
    const dy = Math.trunc(destPoint.y);
    const d = clip(dx, dy, s.w, s.h, this._w, this._h);
    if (!d) return;
    const img = source._ctx!.getImageData(s.x + (d.x - dx), s.y + (d.y - dy), d.w, d.h);
    applyColorMatrix(img.data, filter.matrix);
    this._ctx!.putImageData(img, d.x, d.y);
    this._changed();
  }

  clone(): BitmapData {
    const src = this._live();
    const b = new BitmapData(this._w, this._h, this._transparent, 0);
    b._ctx!.clearRect(0, 0, this._w, this._h);
    b._ctx!.drawImage(src, 0, 0);
    return b;
  }

  /** Frees the pixels. Any later use throws, as in Flash. */
  dispose(): void {
    if (!this._canvas) return;
    for (const t of this._textures.values()) t.destroy(false);
    for (const s of this._sources.values()) s.destroy();
    this._textures.clear();
    this._sources.clear();
    this._canvas.width = 0;
    this._canvas.height = 0;
    this._canvas = null;
    this._ctx = null;
  }

  lock(): void {}
  unlock(): void {}

  // --- internal ---------------------------------------------------------------------------------------------------

  /** Copies an image's rectangle in as the starting pixels (embedded bitmap classes). @internal */
  _setImage(image: CanvasImageSource, x: number, y: number, w: number, h: number): void {
    const ctx = this._ctx!;
    ctx.clearRect(0, 0, this._w, this._h);
    ctx.drawImage(image, x, y, w, h, 0, 0, w, h);
    this._changed();
  }

  /** The texture that shows these pixels. @internal */
  _texture(smooth: boolean): Texture {
    return this._fillTexture(false, smooth);
  }

  /** A texture for a bitmap fill (beginBitmapFill) or a Bitmap. @internal */
  _fillTexture(repeat: boolean, smooth: boolean): Texture {
    const canvas = this._live();
    const key = `${repeat ? 'r' : 'c'}${smooth ? 's' : 'n'}`;
    let tex = this._textures.get(key);
    if (!tex) {
      const source = new CanvasSource({
        resource: canvas,
        scaleMode: smooth ? 'linear' : 'nearest',
        addressMode: repeat ? 'repeat' : 'clamp-to-edge',
        autoGenerateMipmaps: false,
      });
      this._sources.set(key, source);
      tex = new Texture({ source });
      this._textures.set(key, tex);
    }
    return tex;
  }

  /** The pixels, unpremultiplied RGBA (tests, checks). @internal */
  _pixels(): Uint8ClampedArray {
    this._live();
    return this._ctx!.getImageData(0, 0, this._w, this._h).data;
  }

  private _live(): Canvas2D {
    if (!this._canvas) throw invalid();
    return this._canvas;
  }

  private _changed(): void {
    for (const s of this._sources.values()) s.update();
  }

  private _fill(x: number, y: number, w: number, h: number, argb: number): void {
    const r = clip(x, y, w, h, this._w, this._h);
    if (!r) return;
    const a = this._transparent ? (argb >>> 24) & 0xff : 0xff;
    const ctx = this._ctx!;
    ctx.clearRect(r.x, r.y, r.w, r.h);
    if (a === 0) return;
    ctx.fillStyle = `rgba(${(argb >> 16) & 0xff},${(argb >> 8) & 0xff},${argb & 0xff},${a / 255})`;
    ctx.fillRect(r.x, r.y, r.w, r.h);
  }

  private _snapshot(x: number, y: number, w: number, h: number): Canvas2D {
    const { canvas, ctx } = makeCanvas(w, h);
    ctx.drawImage(this._canvas!, x, y, w, h, 0, 0, w, h);
    return canvas;
  }

  /** A canvas the size of this bitmap with `source` drawn on it under `matrix`. */
  private _layerFromBitmap(source: BitmapData, matrix: Matrix | null, smoothing: boolean): Layer {
    const src = source._live();
    const layer = makeCanvas(this._w, this._h);
    const ctx = layer.ctx;
    if (matrix) ctx.setTransform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.tx, matrix.ty);
    ctx.imageSmoothingEnabled = smoothing;
    ctx.drawImage(src, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return layer;
  }

  /** A canvas the size of this bitmap with a display object rendered on it by PixiJS under `matrix`. */
  private _layerFromObject(source: DisplayObject, matrix: Matrix | null): Layer {
    const r = renderer();
    prepareForRender();
    const target = RenderTexture.create({ width: this._w, height: this._h, resolution: 1, antialias: false });
    try {
      const m = matrix
        ? new PixiMatrix(matrix.a, matrix.b, matrix.c, matrix.d, matrix.tx, matrix.ty)
        : new PixiMatrix();
      source._asDrawSource(() =>
        r.render({ container: source.view, target, transform: m, clear: true, clearColor: [0, 0, 0, 0] }),
      );
      const { pixels, width, height } = r.extract.pixels(target);
      unpremultiply(pixels);
      const layer = makeCanvas(this._w, this._h);
      layer.ctx.putImageData(new ImageData(pixels as Uint8ClampedArray<ArrayBuffer>, width, height), 0, 0);
      return layer;
    } finally {
      target.destroy(true);
    }
  }
}

/** Premultiplied RGBA (WebGL's) to straight RGBA (ImageData's), in place. */
function unpremultiply(p: Uint8ClampedArray): void {
  for (let i = 0; i < p.length; i += 4) {
    const a = p[i + 3];
    if (a === 0 || a === 255) continue;
    const k = 255 / a;
    p[i] = p[i] * k;
    p[i + 1] = p[i + 1] * k;
    p[i + 2] = p[i + 2] * k;
  }
}

/** Flash's colour transform on straight RGBA, in place: channel × multiplier + offset, clamped. */
function applyColorTransform(p: Uint8ClampedArray, cx: ColorTransform): void {
  const { redMultiplier: rm, greenMultiplier: gm, blueMultiplier: bm, alphaMultiplier: am } = cx;
  const { redOffset: ro, greenOffset: go, blueOffset: bo, alphaOffset: ao } = cx;
  for (let i = 0; i < p.length; i += 4) {
    p[i] = p[i] * rm + ro;
    p[i + 1] = p[i + 1] * gm + go;
    p[i + 2] = p[i + 2] * bm + bo;
    p[i + 3] = p[i + 3] * am + ao;
  }
}

/** ColorMatrixFilter on straight RGBA, in place (offsets in 0–255; the clamped array clamps). */
function applyColorMatrix(p: Uint8ClampedArray, m: number[]): void {
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i];
    const g = p[i + 1];
    const b = p[i + 2];
    const a = p[i + 3];
    p[i] = m[0] * r + m[1] * g + m[2] * b + m[3] * a + m[4];
    p[i + 1] = m[5] * r + m[6] * g + m[7] * b + m[8] * a + m[9];
    p[i + 2] = m[10] * r + m[11] * g + m[12] * b + m[13] * a + m[14];
    p[i + 3] = m[15] * r + m[16] * g + m[17] * b + m[18] * a + m[19];
  }
}
