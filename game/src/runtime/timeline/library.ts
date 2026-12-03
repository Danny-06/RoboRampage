// One loaded SWF: its characters, atlas pages and images, and display objects made from them.
import {
  Container,
  type Filter,
  ImageSource,
  Matrix,
  Rectangle,
  Sprite,
  Texture,
  type TextureSource,
} from 'pixi.js';
import { applyColorTransform, blendName, GlowFilter } from './effects';
import {
  FORMAT,
  type Char,
  type ColorTransform8,
  type Glow,
  type Matrix6,
  type Quad,
  type SwfDoc,
} from './format';
import { MovieClip } from './movieclip';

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

/** A morph shape shows the quads rasterised for the ratio it is placed at. */
export class MorphShape extends Container {
  private ratio = -1;
  constructor(
    private readonly lib: SwfLibrary,
    readonly charId: number,
  ) {
    super();
    this.setRatio(0);
  }
  setRatio(r: number): void {
    if (r === this.ratio) return;
    const ch = this.lib.char(this.charId);
    if (ch.t !== 'morph') throw new Error(`character ${this.charId} is not a morph`);
    const quads = ch.ratios[String(r)];
    if (!quads) throw new Error(`morph ${this.charId} has no raster for ratio ${r}`);
    for (const c of this.removeChildren()) c.destroy();
    for (const q of quads) this.addChild(this.lib.quadSprite(q));
    this.ratio = r;
  }
}

export class SwfLibrary {
  readonly stats: LibraryStats = { textFields: 0, cxTint: 0, cxFilter: 0, glows: 0, masks: 0, blends: {} };
  /** Run frame scripts (stop()). Off to compare with renders that ignore them. */
  scripts = true;
  /** Effects to leave out, to find which one makes a difference: 'cx', 'glow', 'blend', 'mask'. Tests only. */
  disabled = new Set<string>();
  private readonly pages: { linear: TextureSource; nearest: TextureSource }[] = [];
  private readonly images = new Map<string, { linear: TextureSource; nearest: TextureSource }>();
  private readonly textures = new Map<string, Texture>();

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
    for (const bmp of pages) lib.pages.push(both(bmp));
    await Promise.all(
      Object.entries(doc.images).map(async ([key, file]) => {
        lib.images.set(key, both(await loadBitmap(base + file)));
      }),
    );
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
    tex = new Texture({ source, frame: new Rectangle(x, y, w, h) });
    this.textures.set(id, tex);
    return tex;
  }

  /** A sprite for one textured quad. The quad's matrix maps the uncropped texture's pixels. */
  quadSprite(q: Quad): Sprite {
    const sp = new Sprite(this.texture(q.tex, q.smooth, q.crop));
    const [a, b, c, d, tx, ty] = q.m;
    const u = q.crop ? q.crop[0] : 0;
    const v = q.crop ? q.crop[1] : 0;
    sp.setFromMatrix(new Matrix(a, b, c, d, a * u + c * v + tx, b * u + d * v + ty));
    return sp;
  }

  /** A new display object for a character, as a timeline would place it. */
  create(id: number): Container {
    const ch = this.char(id);
    switch (ch.t) {
      case 'shape': {
        const c = new Container();
        for (const q of ch.q) c.addChild(this.quadSprite(q));
        return c;
      }
      case 'morph':
        return new MorphShape(this, id);
      case 'sprite':
        return new MovieClip(this, id);
      case 'button': {
        // The up state. Pointer states are Phase 4 (SimpleButton).
        const c = new Container();
        for (const r of [...ch.records].sort((p, q) => p.depth - q.depth)) {
          if (!r.states.includes('up')) continue;
          const o = this.create(r.char);
          this.style(o, r.m, r.cx, r.blend, r.filters);
          c.addChild(o);
        }
        return c;
      }
      case 'edittext':
        // Dynamic text is drawn by the text field of Phase 4. Counted so a comparison can name it.
        this.stats.textFields++;
        return new Container();
      default:
        throw new Error(`${this.doc.swf}: character ${id} (${ch.t}) cannot be placed on a timeline`);
    }
  }

  /** Matrix, colour transform, blend mode and filters of a placed object. */
  style(
    o: Container,
    m: Matrix6 | undefined,
    cx: ColorTransform8 | undefined,
    blend: number | undefined,
    filters: Glow[] | undefined,
  ): void {
    const mm = m ?? [1, 0, 0, 1, 0, 0];
    o.setFromMatrix(new Matrix(mm[0], mm[1], mm[2], mm[3], mm[4], mm[5]));
    const off = this.disabled;
    const list: Filter[] = [];
    const cf = applyColorTransform(o, off.has('cx') ? undefined : cx);
    if (cf) {
      list.push(cf);
      this.stats.cxFilter++;
    } else if (cx) this.stats.cxTint++;
    for (const g of off.has('glow') ? [] : (filters ?? [])) {
      list.push(new GlowFilter(g));
      this.stats.glows++;
    }
    o.filters = list.length ? list : null;
    const b = blendName(off.has('blend') ? undefined : blend);
    o.blendMode = b;
    if (b !== 'inherit') this.stats.blends[b] = (this.stats.blends[b] ?? 0) + 1;
  }
}
