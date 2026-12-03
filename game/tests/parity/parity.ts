// Phase 3 parity test, browser side. Driven by tools/asset_parity.mjs: plays every frame of a sprite with the
// game's timeline player and compares it with the decompiler's render of that frame.
//
// Score of a frame: the mean per-pixel difference, premultiplied, 0–255, over the pixels either image covers
// (as in the Phase 2 spike, docs/decisions.md D1). The decompiler's image is cropped to the sprite's bounds over
// its whole timeline, filter padding included, so the offset between the two is searched once per sprite.
import {
  autoDetectRenderer,
  Container,
  Graphics,
  type Renderer,
  RenderTexture,
  Sprite,
  Texture,
} from 'pixi.js';
import { advanceTree, constructTree, MovieClip, nextTickStamp } from '../../src/flash/display/MovieClip';
import { ColorTransform } from '../../src/flash/geom/ColorTransform';
import { blendNameFromFlash, colorTransformFilter, registerEffects } from '../../src/runtime/render/effects';
import { prepareForRender } from '../../src/runtime/render/prepare';
import { SwfLibrary } from '../../src/runtime/timeline/library';

let renderer: Renderer;
let lib: SwfLibrary;

interface Img {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

async function init(): Promise<string> {
  registerEffects();
  renderer = await autoDetectRenderer({
    preference: 'webgl',
    width: 8,
    height: 8,
    backgroundAlpha: 0,
    antialias: false,
    premultipliedAlpha: true,
    useBackBuffer: true, // overlay blending reads the back buffer
  });
  return renderer.name;
}

async function load(base: string, name: string, scripts: boolean): Promise<Record<string, number>> {
  lib = await SwfLibrary.load(base, name);
  lib.scripts = scripts;
  for (const k of (new URLSearchParams(location.search).get('off') ?? '').split(','))
    if (k) lib.disabled.add(k);
  const counts: Record<string, number> = {};
  for (const ch of Object.values(lib.doc.chars)) counts[ch.t] = (counts[ch.t] ?? 0) + 1;
  return counts;
}

async function loadPng(url: string): Promise<Img> {
  const blob = await (await fetch(url)).blob();
  const bmp = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const c = new OffscreenCanvas(bmp.width, bmp.height);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(bmp, 0, 0);
  return g.getImageData(0, 0, bmp.width, bmp.height);
}

/** Renders `root` at (ox, oy) into a w × h image. Pixels come back premultiplied (checked by selfTest). */
function renderAt(root: Container, ox: number, oy: number, w: number, h: number): Img {
  prepareForRender();
  const holder = new Container();
  holder.addChild(root);
  root.position.set(ox, oy);
  const rt = RenderTexture.create({ width: w, height: h, resolution: 1 });
  renderer.render({ container: holder, target: rt, clear: true, clearColor: [0, 0, 0, 0] });
  const px = renderer.extract.pixels(rt);
  holder.removeChild(root);
  holder.destroy();
  rt.destroy(true);
  return { data: px.pixels, width: px.width, height: px.height };
}

function alphaBox(im: Img): { x0: number; y0: number; x1: number; y1: number } | null {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < im.height; y++) {
    for (let x = 0; x < im.width; x++) {
      if (im.data[(y * im.width + x) * 4 + 3] > 16) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
    }
  }
  return x1 < 0 ? null : { x0, y0, x1, y1 };
}

interface Diff {
  mean: number;
  over8: number;
  over32: number;
  covered: number;
  map: Uint8ClampedArray | null;
}

/** Expected (straight alpha) against a window of the render (premultiplied) at (dx, dy). */
function diff(exp: Img, got: Img, dx: number, dy: number, keep: boolean): Diff {
  const W = exp.width;
  const H = exp.height;
  const e = exp.data;
  const r = got.data;
  let sum = 0;
  let over8 = 0;
  let over32 = 0;
  let covered = 0;
  const map = keep ? new Uint8ClampedArray(W * H * 4) : null;
  for (let y = 0; y < H; y++) {
    const gy = y + dy;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const gx = x + dx;
      let ga = 0;
      let gr = 0;
      let gg = 0;
      let gb = 0;
      if (gx >= 0 && gy >= 0 && gx < got.width && gy < got.height) {
        const j = (gy * got.width + gx) * 4;
        gr = r[j];
        gg = r[j + 1];
        gb = r[j + 2];
        ga = r[j + 3];
      }
      const ea = e[i + 3];
      const d = Math.max(
        Math.abs(ea - ga),
        Math.abs((e[i] * ea) / 255 - gr),
        Math.abs((e[i + 1] * ea) / 255 - gg),
        Math.abs((e[i + 2] * ea) / 255 - gb),
      );
      if (ea > 0 || ga > 0) covered++;
      sum += d;
      if (d > 8) over8++;
      if (d > 32) over32++;
      if (map) {
        map[i] = d > 32 ? 255 : d * 4;
        map[i + 1] = d > 8 && d <= 32 ? 200 : 0;
        map[i + 2] = 0;
        map[i + 3] = ea || ga ? 255 : 40;
      }
    }
  }
  const n = Math.max(covered, 1);
  return { mean: sum / n, over8: over8 / n, over32: over32 / n, covered, map };
}

/** Expected, render and difference map side by side, as a PNG data URL. */
function sheet(images: Img[], w: number, h: number): string {
  const c = document.createElement('canvas');
  c.width = w * images.length + 8 * (images.length - 1);
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = '#808080';
  g.fillRect(0, 0, c.width, c.height);
  images.forEach((im, k) => {
    const t = document.createElement('canvas');
    t.width = w;
    t.height = h;
    t.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(im.data), w, h), 0, 0);
    g.drawImage(t, k * (w + 8), 0);
  });
  return c.toDataURL('image/png');
}

const MARGIN = 64;

/** A clip of the library, as a timeline would make it. */
function clipOf(id: number): MovieClip {
  const o = lib.create(id);
  if (!(o instanceof MovieClip)) throw new Error(`character ${id} is not a sprite`);
  return o;
}

/** One frame of a clip that is not on a stage: Flash's frame order for a timeline (docs/architecture.md). */
function step(clip: MovieClip): void {
  nextTickStamp();
  advanceTree(clip);
  constructTree(clip);
}

interface FrameScore {
  f: number;
  mean: number;
  over8: number;
  over32: number;
}

async function runSprite(id: number, frameUrls: string[]) {
  const t0 = performance.now();
  const before = lib.stats.textFields;
  // Pass 1: the union of the local bounds over the frames.
  let root = clipOf(id);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let f = 0; f < frameUrls.length; f++) {
    if (f > 0) step(root);
    const b = root.getBounds(root);
    if (b.width > 0 || b.height > 0) {
      minX = Math.min(minX, b.left);
      minY = Math.min(minY, b.top);
      maxX = Math.max(maxX, b.right);
      maxY = Math.max(maxY, b.bottom);
    }
  }
  root.view.destroy({ children: true });
  if (!isFinite(minX)) [minX, minY, maxX, maxY] = [0, 0, 1, 1];
  // Pass 2: render each frame with a margin, find the offset on the first frame with content, compare.
  root = clipOf(id);
  const frames: FrameScore[] = [];
  let off: { dx: number; dy: number } | null = null;
  let first: Record<string, number> | null = null;
  let worst: { f: number; mean: number; image: string } | null = null;
  for (let f = 0; f < frameUrls.length; f++) {
    if (f > 0) step(root);
    const exp = await loadPng(frameUrls[f]);
    const W = exp.width + 2 * MARGIN;
    const H = exp.height + 2 * MARGIN;
    const padX = Math.max(0, Math.round((exp.width - (maxX - minX)) / 2));
    const padY = Math.max(0, Math.round((exp.height - (maxY - minY)) / 2));
    const got = renderAt(
      root.view,
      -Math.floor(minX) + padX + MARGIN,
      -Math.floor(minY) + padY + MARGIN,
      W,
      H,
    );
    if (!off) {
      const eb = alphaBox(exp);
      const gb = alphaBox(got);
      if ((eb && gb) || f === frameUrls.length - 1) {
        let gx = MARGIN;
        let gy = MARGIN;
        if (eb && gb) {
          gx = Math.round((gb.x0 + gb.x1 - eb.x0 - eb.x1) / 2);
          gy = Math.round((gb.y0 + gb.y1 - eb.y0 - eb.y1) / 2);
        }
        let best = { dx: gx, dy: gy, mean: Infinity };
        for (let dy = gy - 3; dy <= gy + 3; dy++) {
          for (let dx = gx - 3; dx <= gx + 3; dx++) {
            const d = diff(exp, got, dx, dy, false);
            if (d.mean < best.mean) best = { dx, dy, mean: d.mean };
          }
        }
        off = best;
        first = {
          expW: exp.width,
          expH: exp.height,
          boundsW: +(maxX - minX).toFixed(2),
          boundsH: +(maxY - minY).toFixed(2),
          shiftX: best.dx - MARGIN,
          shiftY: best.dy - MARGIN,
        };
      }
    }
    const o = off ?? { dx: MARGIN, dy: MARGIN };
    const d = diff(exp, got, o.dx, o.dy, true);
    frames.push({
      f: f + 1,
      mean: +d.mean.toFixed(3),
      over8: +d.over8.toFixed(4),
      over32: +d.over32.toFixed(4),
    });
    if (!worst || d.mean > worst.mean) {
      const crop = new Uint8ClampedArray(exp.width * exp.height * 4);
      for (let y = 0; y < exp.height; y++) {
        for (let x = 0; x < exp.width; x++) {
          const gy = y + o.dy;
          const gx = x + o.dx;
          if (gx < 0 || gy < 0 || gx >= got.width || gy >= got.height) continue;
          const i = (y * exp.width + x) * 4;
          const j = (gy * got.width + gx) * 4;
          const a = got.data[j + 3];
          for (let k = 0; k < 3; k++) crop[i + k] = a ? (got.data[j + k] * 255) / a : 0;
          crop[i + 3] = a;
        }
      }
      const cropImg = { data: crop, width: exp.width, height: exp.height };
      const mapImg = { data: d.map!, width: exp.width, height: exp.height };
      worst = { f: f + 1, mean: d.mean, image: sheet([exp, cropImg, mapImg], exp.width, exp.height) };
    }
  }
  const stopped = root.isPlaying ? null : root.currentFrame;
  root.view.destroy({ children: true });
  return {
    id,
    frames,
    first,
    worst,
    textFields: lib.stats.textFields - before,
    stoppedAt: stopped,
    ms: performance.now() - t0,
  };
}

/** Frame scripts: a clip with stop() on frame n, played for longer than its length, stays on frame n. */
function checkStops(): { id: number; stop: number[]; frameAfter: number; frames: number }[] {
  const out = [];
  const saved = lib.scripts;
  lib.scripts = true;
  for (const [key, ch] of Object.entries(lib.doc.chars)) {
    if (ch.t !== 'sprite' || !ch.stop) continue;
    const clip = clipOf(Number(key));
    for (let i = 0; i < clip.totalFrames + 5; i++) step(clip);
    out.push({ id: Number(key), stop: ch.stop, frameAfter: clip.currentFrame - 1, frames: clip.totalFrames });
    clip.view.destroy({ children: true });
  }
  lib.scripts = saved;
  return out;
}

/** Readback and blend check: premultiplied pixels; backdrop 192 under 64 gives screen 208, multiply 48, overlay 160. */
function selfTest(): Record<string, unknown> {
  const g = new Graphics().rect(0, 0, 4, 4).fill({ color: 0xffffff, alpha: 0.5 });
  const half = Array.from(renderAt(g, 0, 0, 4, 4).data.slice(0, 4));
  g.destroy();
  const blends: Record<string, number> = {};
  for (const mode of ['normal', 'screen', 'multiply', 'overlay'] as const) {
    const stage = new Container();
    stage.addChild(new Graphics().rect(0, 0, 4, 4).fill(0xc0c0c0));
    const top = new Graphics().rect(0, 0, 4, 4).fill(0x404040);
    top.blendMode = blendNameFromFlash(mode);
    stage.addChild(top);
    blends[mode] = renderAt(stage, 0, 0, 4, 4).data[0];
    stage.destroy({ children: true });
  }
  // Over a transparent backdrop, overlay must leave the top layer as it is (64, alpha 255).
  const lone = new Container();
  const top = new Graphics().rect(0, 0, 4, 4).fill(0x404040);
  top.blendMode = 'overlay';
  lone.addChild(top);
  const overlayOnClear = Array.from(renderAt(lone, 0, 0, 4, 4).data.slice(0, 4));
  lone.destroy({ children: true });
  // The same blends set on a container that holds the top layer, as the timeline player does.
  const onContainer: Record<string, number> = {};
  for (const mode of ['normal', 'screen', 'multiply', 'overlay'] as const) {
    const stage = new Container();
    stage.addChild(new Graphics().rect(0, 0, 4, 4).fill(0xc0c0c0));
    const holder = new Container();
    holder.addChild(new Graphics().rect(0, 0, 4, 4).fill(0x404040));
    holder.blendMode = blendNameFromFlash(mode);
    stage.addChild(holder);
    onContainer[mode] = renderAt(stage, 0, 0, 4, 4).data[0];
    stage.destroy({ children: true });
  }
  // Flash colour transform that keeps alpha and replaces the colour with orange (the HUD bars use it).
  const box = new Container();
  box.addChild(new Graphics().rect(0, 0, 4, 4).fill(0x2080c0));
  const cf = colorTransformFilter(box, new ColorTransform(0, 0, 0, 1, 255, 51, 0, 0));
  box.filters = cf ? [cf] : null;
  const orange = Array.from(renderAt(box, 0, 0, 4, 4).data.slice(0, 4));
  box.destroy({ children: true });
  // Blend set on a clip two containers above the drawn object, as a placed MovieClip holding a shape has it.
  const nested: Record<string, number> = {};
  for (const mode of ['normal', 'screen', 'multiply', 'overlay'] as const) {
    const stage = new Container();
    stage.addChild(new Graphics().rect(0, 0, 4, 4).fill(0xc0c0c0));
    const clip = new Container();
    const shape = new Container();
    const sp = new Sprite(Texture.WHITE);
    sp.width = 4;
    sp.height = 4;
    sp.tint = 0x404040;
    shape.addChild(sp);
    clip.addChild(shape);
    clip.blendMode = blendNameFromFlash(mode);
    stage.addChild(clip);
    nested[mode] = renderAt(stage, 0, 0, 4, 4).data[0];
    stage.destroy({ children: true });
  }
  // The same over a backdrop that is drawn through a filter (the HUD bar's colour transform).
  const overFiltered: Record<string, number[]> = {};
  for (const mode of ['normal', 'screen', 'overlay'] as const) {
    const stage = new Container();
    const back = new Container();
    back.addChild(new Graphics().rect(0, 0, 4, 4).fill(0x2080c0));
    const f = colorTransformFilter(back, new ColorTransform(0, 0, 0, 1, 255, 51, 0, 0));
    back.filters = f ? [f] : null;
    stage.addChild(back);
    const clip = new Container();
    const sp = new Sprite(Texture.WHITE);
    sp.width = 4;
    sp.height = 4;
    sp.tint = 0x404040;
    clip.addChild(sp);
    clip.blendMode = blendNameFromFlash(mode);
    stage.addChild(clip);
    overFiltered[mode] = Array.from(renderAt(stage, 0, 0, 4, 4).data.slice(0, 4));
    stage.destroy({ children: true });
  }
  return { half, blends, overlayOnClear, onContainer, orange, nested, overFiltered };
}

declare global {
  interface Window {
    parity: {
      init: typeof init;
      load: typeof load;
      runSprite: typeof runSprite;
      checkStops: typeof checkStops;
      selfTest: typeof selfTest;
      probe: typeof probe;
      stats: () => SwfLibrary['stats'];
    };
  }
}

/** Diagnostics: frame 1 of a sprite drawn with only its first k children, for each k (masks off). */
function probe(id: number): string[] {
  const saved = new Set(lib.disabled);
  lib.disabled.add('mask');
  const clip = clipOf(id);
  const b = clip.getBounds(clip);
  const w = Math.ceil(b.width) + 8;
  const h = Math.ceil(b.height) + 8;
  const shots: Img[] = [];
  const kids = Array.from({ length: clip.numChildren }, (_, i) => clip.getChildAt(i));
  const shown = kids.map((ch) => ch.visible);
  for (let k = 1; k <= kids.length; k++) {
    kids.forEach((ch, i) => (ch.visible = i < k && shown[i]));
    const img = renderAt(clip.view, -b.left + 4, -b.top + 4, w, h);
    const straight = new Uint8ClampedArray(img.data.length);
    for (let i = 0; i < img.data.length; i += 4) {
      const a = img.data[i + 3];
      for (let j = 0; j < 3; j++) straight[i + j] = a ? (img.data[i + j] * 255) / a : 0;
      straight[i + 3] = a;
    }
    shots.push({ data: straight, width: w, height: h });
  }
  clip.view.destroy({ children: true });
  lib.disabled = saved;
  return shots.map((s) => sheet([s], w, h));
}

window.parity = { init, load, runSprite, checkStops, selfTest, probe, stats: () => lib.stats };
