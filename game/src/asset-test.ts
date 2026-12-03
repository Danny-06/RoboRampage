// The asset test page (PLAN.md Phase 4 gate): one clip from each SWF, made through the asset registry
// (getDefinitionByName) and played by the game loop, with its labels and named children.
//
// The stage shows a 4 × 4 grid, one cell per SWF. The panel shows the selected SWF: any of its symbols can be
// put in the cell; the clip's frame and label update live; labels and named children (two levels down) are
// listed and checked: a label must take the clip to its frame, a named child must be reachable by
// getChildByName and as a property of its parent. The audio SWF has no clips: its sounds can be played.
//
// window.assetTest is for the smoke test (tests/smoke/asset-test.spec.ts).
import { Bitmap } from './flash/display/Bitmap';
import { BitmapData } from './flash/display/BitmapData';
import type { DisplayObject } from './flash/display/DisplayObject';
import { DisplayObjectContainer } from './flash/display/DisplayObjectContainer';
import { MovieClip } from './flash/display/MovieClip';
import { Shape } from './flash/display/Shape';
import { Sprite } from './flash/display/Sprite';
import { MouseEvent } from './flash/events/MouseEvent';
import { Sound } from './flash/media/Sound';
import { TextField } from './flash/text/TextField';
import { TextFormat } from './flash/text/TextFormat';
import { getDefinitionByName } from './flash/utils/getDefinitionByName';
import { loadSwf } from './runtime/assets';
import { unlockAudio } from './runtime/audio/audio';
import { clock } from './runtime/clock';
import { errorText, reportedErrorCount, reportError } from './runtime/errors';
import { attachOverlay } from './runtime/overlay';
import { Player } from './runtime/player';
import type { SwfLibrary } from './runtime/timeline/library';

const CELL = 150;
const MAIN_SWF = 'roborampage_original.swf';

interface Cell {
  url: string;
  lib: SwfLibrary;
  box: Sprite;
  symbol: string | null;
  obj: DisplayObject | null;
}

/** What the smoke test reads. */
interface Report {
  url: string;
  symbol: string | null;
  kind: string;
  totalFrames: number;
  labels: { clip: string; label: string; ok: boolean }[];
  named: { path: string; ok: boolean }[];
}

const canvas = document.getElementById('stage') as HTMLCanvasElement;
const panel = document.getElementById('panel')!;
const cells: Cell[] = [];
let selected = 0;
let live: HTMLElement | null = null;

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text = '',
  parent?: HTMLElement,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.textContent = text;
  parent?.appendChild(e);
  return e;
}

function symbolKind(lib: SwfLibrary, name: string): string {
  return lib.char(lib.doc.symbols[name]).t;
}

/** The symbol shown first: the sprite with the most labels, then named children, then frames. */
function pick(lib: SwfLibrary): string | null {
  let best: string | null = null;
  let score = -1;
  for (const [name, id] of Object.entries(lib.doc.symbols)) {
    const ch = lib.char(id);
    if (ch.t !== 'sprite' || ch.root) continue;
    const names = new Set<string>();
    for (const f of ch.frames) for (const op of f) if ('name' in op && op.name) names.add(op.name);
    const s = Object.keys(ch.labels).length * 1000 + names.size * 10 + Math.min(ch.frames.length, 9);
    if (s > score) [best, score] = [name, s];
  }
  return best;
}

/** A new instance of a symbol's class, found by name as the game finds it. */
function instance(name: string): DisplayObject {
  const cls = getDefinitionByName(name) as new () => unknown;
  const o = new cls();
  if (o instanceof BitmapData) return new Bitmap(o);
  if (o instanceof Sound) {
    const s = new Shape(); // a sound has nothing to show
    s.graphics.beginFill(0x3366cc);
    s.graphics.drawRect(0, 0, 40, 40);
    return s;
  }
  return o as DisplayObject;
}

/** Puts a symbol in a cell, scaled to fit and centred. */
function show(cell: Cell, symbol: string | null): void {
  if (cell.obj) cell.box.removeChild(cell.obj);
  cell.obj = null;
  cell.symbol = symbol;
  if (!symbol) return;
  const o = instance(symbol);
  cell.box.addChild(o);
  const b = o.getBounds(o);
  const s = Math.min(1, (CELL - 10) / Math.max(1, b.width), (CELL - 30) / Math.max(1, b.height));
  o.scaleX = o.scaleY = s;
  o.x = CELL / 2 - (b.x + b.width / 2) * s;
  o.y = 20 + (CELL - 20) / 2 - (b.y + b.height / 2) * s;
  cell.box.setChildIndex(o, 1); // above the background, below the caption
  cell.obj = o;
}

function caption(text: string): TextField {
  const t = new TextField();
  t.defaultTextFormat = new TextFormat('_sans', 10, 0xffffff);
  t.selectable = false;
  t.autoSize = 'left';
  t.text = text;
  t.x = 3;
  t.y = 2;
  return t;
}

function makeCell(index: number, url: string, lib: SwfLibrary): Cell {
  const box = new Sprite();
  box.x = (index % 4) * CELL;
  box.y = Math.floor(index / 4) * CELL;
  const back = new Shape();
  back.graphics.lineStyle(1, 0x444444);
  back.graphics.beginFill(0x111111);
  back.graphics.drawRect(0.5, 0.5, CELL - 1, CELL - 1);
  box.addChild(back);
  box.addChild(caption(url.replace(/^assets\//, '').replace(/\.swf$/, '')));
  const mask = new Shape();
  mask.graphics.beginFill(0);
  mask.graphics.drawRect(0, 0, CELL, CELL);
  box.addChild(mask);
  box.mask = mask;
  const cell: Cell = { url, lib, box, symbol: null, obj: null };
  return cell;
}

// --- checks -------------------------------------------------------------------------------------------------------

function isNamed(o: DisplayObject): boolean {
  return !/^instance\d+$/.test(o.name);
}

/** Named children two levels down, each with whether its parent reaches it by name and as a property. */
function namedChildren(
  o: DisplayObject,
  path: string,
  depth: number,
  out: { path: string; obj: DisplayObject; ok: boolean }[],
): void {
  if (!(o instanceof DisplayObjectContainer) || depth === 0) return;
  for (let i = 0; i < o.numChildren; i++) {
    const c = o.getChildAt(i);
    if (!isNamed(c)) continue;
    const ok = o.getChildByName(c.name) === c && (o as unknown as Record<string, unknown>)[c.name] === c;
    const p = `${path}.${c.name}`;
    out.push({ path: p, obj: c, ok });
    namedChildren(c, p, depth - 1, out);
  }
}

/** Each label of the clip and of its named clips: gotoAndStop takes a fresh copy there. */
function labelChecks(symbol: string): { clip: string; label: string; ok: boolean }[] {
  const out: { clip: string; label: string; ok: boolean }[] = [];
  const root = instance(symbol);
  const clips: { path: string; mc: MovieClip }[] = [];
  if (root instanceof MovieClip) clips.push({ path: symbol, mc: root });
  const named: { path: string; obj: DisplayObject; ok: boolean }[] = [];
  namedChildren(root, symbol, 2, named);
  for (const n of named) if (n.obj instanceof MovieClip) clips.push({ path: n.path, mc: n.obj });
  for (const { path, mc } of clips) {
    const labels = mc._def?.labels ?? {};
    for (const [label, frame] of Object.entries(labels)) {
      mc.gotoAndStop(label);
      out.push({ clip: path, label, ok: mc.currentFrame === frame + 1 && mc.currentLabel === label });
    }
  }
  return out;
}

function report(cell: Cell): Report {
  const o = cell.obj;
  const named: { path: string; obj: DisplayObject; ok: boolean }[] = [];
  if (o && cell.symbol) namedChildren(o, cell.symbol, 2, named);
  return {
    url: cell.url,
    symbol: cell.symbol,
    kind: cell.symbol ? symbolKind(cell.lib, cell.symbol) : 'none',
    totalFrames: o instanceof MovieClip ? o.totalFrames : 0,
    labels: cell.symbol ? labelChecks(cell.symbol) : [],
    named: named.map(({ path, ok }) => ({ path, ok })),
  };
}

// --- panel --------------------------------------------------------------------------------------------------------

function renderPanel(): void {
  panel.textContent = '';
  const nav = el('div', '', panel);
  cells.forEach((c, i) => {
    const b = el('button', c.url.replace(/^assets\//, ''), nav);
    if (i === selected) b.className = 'on';
    b.onclick = () => select(i);
  });
  const cell = cells[selected];
  if (!cell) return;
  const kinds: Record<string, number> = {};
  for (const name of Object.keys(cell.lib.doc.symbols)) {
    const k = symbolKind(cell.lib, name);
    kinds[k] = (kinds[k] ?? 0) + 1;
  }
  el('h2', cell.url, panel);
  el(
    'div',
    `symbols: ${Object.entries(kinds)
      .map(([k, n]) => `${n} ${k}`)
      .join(', ')}`,
    panel,
  );

  const choose = el('select', '', panel);
  for (const name of Object.keys(cell.lib.doc.symbols).sort()) {
    const k = symbolKind(cell.lib, name);
    if (k === 'font') continue;
    const opt = el('option', `${name} (${k})`, choose);
    opt.value = name;
    opt.selected = name === cell.symbol;
  }
  choose.onchange = () => {
    if (symbolKind(cell.lib, choose.value) === 'sound') {
      unlockAudio();
      new (getDefinitionByName(choose.value) as new () => Sound)().play();
    }
    show(cell, choose.value);
    renderPanel();
  };

  const o = cell.obj;
  if (o instanceof MovieClip) {
    el('h3', 'clip', panel);
    live = el('div', '', panel);
    live.className = 'live';
    const ctl = el('div', '', panel);
    el('button', 'play', ctl).onclick = () => o.play();
    el('button', 'stop', ctl).onclick = () => o.stop();
    el('button', '◀', ctl).onclick = () => o.prevFrame();
    el('button', '▶', ctl).onclick = () => o.nextFrame();
  } else live = null;

  if (cell.symbol) {
    const r = report(cell);
    el('h3', `labels (${r.labels.length}, of the clip and its named clips)`, panel);
    const ul = el('ul', '', panel);
    for (const l of r.labels) {
      const li = el('li', `${l.clip}: ${l.label} ${l.ok ? '✓' : '✗'}`, ul);
      if (!l.ok) li.className = 'bad';
    }
    if (o instanceof MovieClip)
      for (const label of Object.keys(o._def?.labels ?? {}))
        el('button', `gotoAndPlay("${label}")`, panel).onclick = () => o.gotoAndPlay(label);
    el('h3', `named children (${r.named.length}, two levels)`, panel);
    const nl = el('ul', '', panel);
    for (const n of r.named) {
      const li = el('li', `${n.path} ${n.ok ? '✓' : '✗'}`, nl);
      if (!n.ok) li.className = 'bad';
    }
  }

  if (Object.values(cell.lib.doc.symbols).some((id) => cell.lib.char(id).t === 'sound')) {
    el('h3', 'sounds (click to play)', panel);
    const box = el('div', '', panel);
    for (const name of Object.keys(cell.lib.doc.symbols).sort()) {
      if (symbolKind(cell.lib, name) !== 'sound') continue;
      el('button', name.replace(/^assets\.(audio\.)?/, ''), box).onclick = () => {
        unlockAudio();
        const ch = new (getDefinitionByName(name) as new () => Sound)().play();
        if (!ch) reportError(new Error(`${name}: no channel (no audio, or not decoded)`), 'asset test');
      };
    }
  }
}

function updateLive(): void {
  const o = cells[selected]?.obj;
  if (live && o instanceof MovieClip)
    live.textContent = `${o.constructor.name}  frame ${o.currentFrame}/${o.totalFrames}  label ${o.currentLabel ?? '—'}  ${o.isPlaying ? 'playing' : 'stopped'}`;
}

let highlight: Shape | null = null;
function select(i: number): void {
  selected = i;
  const c = cells[i];
  if (highlight && c) {
    highlight.x = c.box.x;
    highlight.y = c.box.y;
  }
  renderPanel();
}

// --- start --------------------------------------------------------------------------------------------------------

async function main(): Promise<void> {
  const player = await Player.create({ canvas, width: 600, height: 600, background: 0x000000 });
  attachOverlay(player);
  const res = await fetch(`${import.meta.env.BASE_URL}assets-manifest.json`);
  const manifest = (await res.json()) as Record<string, { swf: string }>;
  const urls = [...new Set(Object.values(manifest).map((e) => e.swf))].sort((a, b) =>
    a === MAIN_SWF ? -1 : b === MAIN_SWF ? 1 : a.localeCompare(b),
  );
  const libs = await Promise.all(urls.map((u) => loadSwf(u)));
  urls.forEach((url, i) => {
    const cell = makeCell(i, url, libs[i]);
    player.stage.addChild(cell.box);
    cells.push(cell);
    try {
      show(cell, pick(libs[i]));
    } catch (e) {
      reportError(e, `asset test ${url}`);
    }
  });
  highlight = new Shape();
  highlight.graphics.lineStyle(2, 0xffcc00);
  highlight.graphics.drawRect(1, 1, CELL - 2, CELL - 2);
  player.stage.addChild(highlight);
  player.stage.addEventListener(MouseEvent.CLICK, () => {
    const i = Math.floor(player.stage._mouseY / CELL) * 4 + Math.floor(player.stage._mouseX / CELL);
    if (cells[i]) select(i);
  });
  select(0);
  const before = player.onRender;
  player.onRender = () => {
    before?.();
    updateLive();
  };
  player.start();
  Object.assign(window, {
    assetTest: {
      reports: () => cells.map(report),
      ticks: () => clock.ticks,
      errors: () => reportedErrorCount(),
      frameOf: (i: number) => (cells[i]?.obj instanceof MovieClip ? cells[i].obj.currentFrame : 0),
      objectOf: (i: number) => cells[i]?.obj ?? null,
    },
  });
  document.body.dataset.ready = 'true';
}

main().catch((e: unknown) => {
  panel.textContent = `Failed: ${errorText(e)}`;
  reportError(e, 'asset test');
});
