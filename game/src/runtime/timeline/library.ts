// One loaded SWF: its characters, atlas pages and images, and the Flash display objects made from them.
import {
  ImageSource,
  Matrix as PixiMatrix,
  Rectangle as PixiRectangle,
  Sprite as PixiSprite,
  Texture,
  type TextureSource,
} from 'pixi.js';
import { ColorTransform } from '../../flash/geom/ColorTransform';
import { Matrix } from '../../flash/geom/Matrix';
import { Rectangle } from '../../flash/geom/Rectangle';
import type { DisplayObject } from '../../flash/display/DisplayObject';
import { MorphShape, type MorphSource } from '../../flash/display/MorphShape';
import { MovieClip } from '../../flash/display/MovieClip';
import type { LayerState, TimelineHost } from '../../flash/display/timelineLinks';
import { Shape } from '../../flash/display/Shape';
import { SimpleButton } from '../../flash/display/SimpleButton';
import { Sprite } from '../../flash/display/Sprite';
import { GlowFilter } from '../../flash/filters/GlowFilter';
import { blendNameFromSwf, colorTransformFilter } from '../render/effects';
import { embeddedFamily, loadEmbeddedFont } from '../text/fonts';
import { createTextField } from './textfields';
import { FORMAT, type Char, type Quad, type SpriteChar, type SwfDoc } from './format';

export interface LibraryStats {
  textFields: number;
  cxTint: number;
  cxFilter: number;
  glows: number;
  masks: number;
  blends: Record<string, number>;
}

async function loadBitmap(url: string): Promise<ImageBitmap> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  // No colour management. Premultiplied here: WebGL ignores its premultiply-on-upload flag for an ImageBitmap,
  // so the sources below are marked as already premultiplied.
  return createImageBitmap(await res.blob(), {
    premultiplyAlpha: 'premultiply',
    colorSpaceConversion: 'none',
  });
}

export class SwfLibrary implements TimelineHost, MorphSource {
  readonly stats: LibraryStats = { textFields: 0, cxTint: 0, cxFilter: 0, glows: 0, masks: 0, blends: {} };
  /** Run frame scripts (stop()). Off to compare with renders that ignore them. */
  scripts = true;
  /** Effects to leave out, to find which one makes a difference: 'cx', 'glow', 'blend', 'mask'. Tests only. */
  disabled = new Set<string>();
  /** The class of each sprite or button character that has one (runtime/assets.ts sets them). */
  readonly classes = new Map<number, new () => DisplayObject>();
  private readonly pages: { linear: TextureSource; nearest: TextureSource }[] = [];
  private readonly images = new Map<
    string,
    { linear: TextureSource; nearest: TextureSource; bitmap: ImageBitmap }
  >();
  private readonly textures = new Map<string, Texture>();
  private readonly pageBitmaps: ImageBitmap[] = [];

  private constructor(
    readonly doc: SwfDoc,
    readonly base: string,
  ) {}

  /** Loads `<base><name>.json` and its pages and images. `base` ends with '/'. */
  static async load(base: string, name: string): Promise<SwfLibrary> {
    const res = await fetch(`${base}${name}.json`);
    if (!res.ok) throw new Error(`${base}${name}.json: HTTP ${res.status}`);
    const doc = (await res.json()) as SwfDoc;
    if (doc.format !== FORMAT) throw new Error(`${name}.json: format ${doc.format}, expected ${FORMAT}`);
    const lib = new SwfLibrary(doc, base);
    const both = (bmp: ImageBitmap) => ({
      linear: new ImageSource({ resource: bmp, scaleMode: 'linear', alphaMode: 'premultiplied-alpha' }),
      nearest: new ImageSource({ resource: bmp, scaleMode: 'nearest', alphaMode: 'premultiplied-alpha' }),
    });
    const pages = await Promise.all(doc.pages.map((p) => loadBitmap(base + p)));
    for (const bmp of pages) {
      lib.pages.push(both(bmp));
      lib.pageBitmaps.push(bmp);
    }
    await Promise.all(
      Object.entries(doc.images).map(async ([key, file]) => {
        const bitmap = await loadBitmap(base + file);
        lib.images.set(key, { ...both(bitmap), bitmap });
      }),
    );
    // Each embedded font as its own browser family (runtime/text/fonts.ts). Device fonts have no file.
    const fonts: Promise<void>[] = [];
    for (const [id, ch] of Object.entries(doc.chars)) {
      if (ch.t === 'font' && ch.file)
        fonts.push(
          loadEmbeddedFont(
            embeddedFamily(doc.swf, Number(id)),
            ch.name,
            base + ch.file,
            ch.bold === true,
            ch.italic === true,
          ),
        );
    }
    await Promise.all(fonts);
    return lib;
  }

  char(id: number): Char {
    const ch = this.doc.chars[String(id)];
    if (!ch) throw new Error(`${this.doc.swf}: no character ${id}`);
    return ch;
  }

  /** A texture key at the given sampling, optionally cropped (texture pixels). */
  texture(key: string, smooth: boolean, crop?: [number, number, number, number]): Texture {
    const id = `${key}|${smooth ? 1 : 0}|${crop ? crop.join(',') : ''}`;
    let tex = this.textures.get(id);
    if (tex) return tex;
    let source: TextureSource;
    let x = 0;
    let y = 0;
    let w: number;
    let h: number;
    const frame = this.doc.textures[key];
    const image = this.images.get(key);
    if (frame) {
      const page = this.pages[frame[0]];
      if (!page) throw new Error(`${this.doc.swf}: texture ${key} on missing page ${frame[0]}`);
      source = smooth ? page.linear : page.nearest;
      [, x, y, w, h] = frame;
    } else if (image) {
      source = smooth ? image.linear : image.nearest;
      w = source.width;
      h = source.height;
    } else {
      throw new Error(`${this.doc.swf}: no texture ${key}`);
    }
    if (crop) {
      x += crop[0];
      y += crop[1];
      w = crop[2];
      h = crop[3];
    }
    tex = new Texture({ source, frame: new PixiRectangle(x, y, w, h) });
    this.textures.set(id, tex);
    return tex;
  }

  /** The pixels of a texture key, premultiplied, as an ImageBitmap and the rectangle inside it. */
  texturePixels(key: string): { bitmap: ImageBitmap; x: number; y: number; w: number; h: number } {
    const frame = this.doc.textures[key];
    if (frame)
      return { bitmap: this.pageBitmaps[frame[0]], x: frame[1], y: frame[2], w: frame[3], h: frame[4] };
    const image = this.images.get(key);
    if (image) return { bitmap: image.bitmap, x: 0, y: 0, w: image.bitmap.width, h: image.bitmap.height };
    throw new Error(`${this.doc.swf}: no texture ${key}`);
  }

  /** A sprite for one textured quad, and its bounds. The quad's matrix maps the uncropped texture's pixels. */
  quadSprite(q: Quad): { sprite: PixiSprite; bounds: Rectangle } {
    const tex = this.texture(q.tex, q.smooth, q.crop);
    const sp = new PixiSprite(tex);
    const [a, b, c, d, tx, ty] = q.m;
    const u = q.crop ? q.crop[0] : 0;
    const v = q.crop ? q.crop[1] : 0;
    const m = new Matrix(a, b, c, d, a * u + c * v + tx, b * u + d * v + ty);
    sp.setFromMatrix(new PixiMatrix(m.a, m.b, m.c, m.d, m.tx, m.ty));
    return { sprite: sp, bounds: transformedBox(tex.frame.width, tex.frame.height, m) };
  }

  /** @internal MorphSource */
  morphQuads(charId: number, ratio: number): { sprite: PixiSprite; bounds: Rectangle }[] {
    const ch = this.char(charId);
    if (ch.t !== 'morph') throw new Error(`character ${charId} is not a morph`);
    const quads = ch.ratios[String(ratio)];
    if (!quads) throw new Error(`morph ${charId} has no raster for ratio ${ratio}`);
    return quads.map((q) => this.quadSprite(q));
  }

  /** The timeline of a sprite character. */
  spriteDef(id: number): SpriteChar {
    const ch = this.char(id);
    if (ch.t !== 'sprite') throw new Error(`${this.doc.swf}: character ${id} is not a sprite`);
    return ch;
  }

  /** A new display object for a character, as a timeline would place it. */
  create(id: number): DisplayObject {
    const ch = this.char(id);
    switch (ch.t) {
      case 'shape': {
        const s = new Shape();
        for (const q of ch.q) {
          const { sprite, bounds } = this.quadSprite(q);
          s._addQuad(sprite, bounds);
        }
        return s;
      }
      case 'morph':
        return new MorphShape(this, id);
      case 'sprite': {
        // A symbol with a class is an instance of that class, which gets the timeline in its constructor.
        const cls = this.classes.get(id);
        if (cls) return new cls();
        const mc = new MovieClip();
        mc._attachTimeline(this, ch);
        return mc;
      }
      case 'button': {
        const cls = this.classes.get(id);
        if (cls) return new cls();
        const s = this.buttonStates(id);
        const b = new SimpleButton(s.up, s.over, s.down, s.hit);
        b.trackAsMenu = s.trackAsMenu;
        return b;
      }
      case 'edittext':
        this.stats.textFields++;
        return createTextField(this, ch);
      default:
        throw new Error(`${this.doc.swf}: character ${id} (${ch.t}) cannot be placed on a timeline`);
    }
  }

  /** The four states of a button character: each a sprite holding the records for that state, in depth order. */
  buttonStates(id: number): {
    up: Sprite;
    over: Sprite;
    down: Sprite;
    hit: Sprite;
    trackAsMenu: boolean;
  } {
    const ch = this.char(id);
    if (ch.t !== 'button') throw new Error(`${this.doc.swf}: character ${id} is not a button`);
    const state = (name: 'up' | 'over' | 'down' | 'hit') => {
      const s = new Sprite();
      for (const r of [...ch.records].sort((p, q) => p.depth - q.depth)) {
        if (!r.states.includes(name)) continue;
        const o = this.create(r.char);
        this.style(o, { char: r.char, bornAt: 0, m: r.m, cx: r.cx, blend: r.blend, filters: r.filters });
        s.addChild(o);
      }
      return s;
    };
    return {
      up: state('up'),
      over: state('over'),
      down: state('down'),
      hit: state('hit'),
      trackAsMenu: ch.trackAsMenu,
    };
  }

  /** Matrix, colour transform, blend mode, filters, ratio, clip depth and name of a placed object. */
  style(o: DisplayObject, s: LayerState): void {
    const off = this.disabled;
    if (!o._scriptedTransform) {
      const m = s.m ?? [1, 0, 0, 1, 0, 0];
      o._setMatrix(new Matrix(m[0], m[1], m[2], m[3], m[4], m[5]), false);
      const cx = off.has('cx') || !s.cx ? new ColorTransform() : new ColorTransform(...s.cx);
      if (s.cx && !off.has('cx')) {
        // Counted for the parity report: a transform that tint and alpha cannot express needs a filter.
        if (colorTransformFilter(o.view, cx)) this.stats.cxFilter++;
        else this.stats.cxTint++;
      }
      o._setColorTransform(cx, false);
    }
    const glows = off.has('glow') ? undefined : s.filters;
    if (glows !== o._timelineFilters) {
      // Timeline glows show in `filters` as GlowFilter objects, as in Flash. Only redone when the list changes.
      o._timelineFilters = glows;
      o.filters = (glows ?? []).map(
        (g) =>
          new GlowFilter(
            (g.color[0] << 16) | (g.color[1] << 8) | g.color[2],
            g.color[3] / 255,
            g.blurX,
            g.blurY,
            g.strength,
            g.passes,
            g.inner,
            g.knockout,
          ),
      );
      this.stats.glows += glows?.length ?? 0;
    }
    const b = blendNameFromSwf(off.has('blend') ? undefined : s.blend);
    o.view.blendMode = b;
    if (b !== 'inherit') this.stats.blends[b] = (this.stats.blends[b] ?? 0) + 1;
    const clip = off.has('mask') ? 0 : (s.clip ?? 0);
    if (s.clip !== undefined && off.has('mask')) o.visible = false; // diagnostics: masks hidden, nothing clipped
    if (clip !== o._clipDepth) {
      o._clipDepth = clip;
      if (clip > 0) this.stats.masks++;
      o._parent?._syncViews();
    }
    if (o instanceof MorphShape) o._setRatio(s.ratio ?? 0);
    if (s.name !== undefined) o.name = s.name;
  }
}

function transformedBox(w: number, h: number, m: Matrix): Rectangle {
  const xs = [m.tx, m.a * w + m.tx, m.c * h + m.tx, m.a * w + m.c * h + m.tx];
  const ys = [m.ty, m.b * w + m.ty, m.d * h + m.ty, m.b * w + m.d * h + m.ty];
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  return new Rectangle(x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0);
}
