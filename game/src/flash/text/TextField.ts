// flash.text.TextField: the parts the game uses (API census): text, htmlText, defaultTextFormat, setTextFormat,
// getTextFormat, textColor, textWidth, textHeight, autoSize, embedFonts, multiline, wordWrap, selectable.
//
// The text is a list of characters with formats. Layout follows Flash's text field box: a 2 px gutter on every
// side, paragraphs split at '\r' (Flash turns '\n' into '\r'), words wrapped at the box width when wordWrap is on,
// each line as high as its tallest run plus the leading. Each run is drawn by a PixiJS Text. Glyph shapes,
// advance widths and line heights come from the browser's font engine, not Flash's: close, not identical.
import { Container, Graphics as PixiGraphics, Text, TextStyle, CanvasTextMetrics } from 'pixi.js';
import { Point } from '../geom/Point';
import { Rectangle } from '../geom/Rectangle';
import { InteractiveObject } from '../display/InteractiveObject';
import { deviceFamily, embeddedFamilyByName } from '../../runtime/text/fonts';
import { onPrepare } from '../../runtime/render/prepare';
import { TextFormat, defaultFieldFormat } from './TextFormat';

const GUTTER = 2;

interface Run {
  text: string;
  fmt: TextFormat;
}

/** Fields whose layout must be redone before the next render. */
const pending = new Set<TextField>();
export function layoutAllTextFields(): void {
  for (const t of pending) t._layout();
  pending.clear();
}
onPrepare(layoutAllTextFields);

export class TextField extends InteractiveObject {
  private _chars: { c: string; fmt: TextFormat }[] = [];
  private _default = defaultFieldFormat();
  private _boxX = 0;
  private _boxY = 0;
  private _boxW = 100;
  private _boxH = 100;
  private _autoSize = 'none';
  private _embedFonts = false;
  private _wordWrap = false;
  private _textW = 0;
  private _textH = 0;
  private _dirty = true;
  private readonly _content = new Container();
  private readonly _frame = new PixiGraphics();
  /** Fonts this field has from its SWF (name → browser family): a timeline field's own embedded font. @internal */
  _ownFonts = new Map<string, string>();
  multiline = false;
  selectable = true;
  antiAliasType = 'normal';
  border = false;
  borderColor = 0;
  background = false;
  backgroundColor = 0xffffff;
  maxChars = 0;
  type = 'dynamic';

  constructor() {
    super(new Container());
    this.view.addChild(this._frame, this._content);
    this._invalidate();
  }

  // --- box ------------------------------------------------------------------------------------------------------

  /** Sets the field's box in its own coordinates (timeline fields: the SWF bounds). @internal */
  _setBox(x: number, y: number, w: number, h: number): void {
    this._boxX = x;
    this._boxY = y;
    this._boxW = Math.max(0, w);
    this._boxH = Math.max(0, h);
    this._invalidate();
  }

  override get width(): number {
    this._layout();
    return this._boxW * Math.abs(this.scaleX);
  }
  override set width(v: number) {
    this._boxW = Math.max(0, v / (Math.abs(this.scaleX) || 1));
    this._invalidate();
  }
  override get height(): number {
    this._layout();
    return this._boxH * Math.abs(this.scaleY);
  }
  override set height(v: number) {
    this._boxH = Math.max(0, v / (Math.abs(this.scaleY) || 1));
    this._invalidate();
  }

  /** @internal */
  override _ownBounds(): Rectangle | null {
    this._layout();
    return new Rectangle(this._boxX, this._boxY, this._boxW, this._boxH);
  }
  /** @internal */
  override _hitOwn(local: Point): boolean {
    const b = this._ownBounds();
    return !!b && b.contains(local.x, local.y);
  }

  // --- text and formats -----------------------------------------------------------------------------------------

  get text(): string {
    return this._chars.map((c) => c.c).join('');
  }
  set text(v: string) {
    const s = String(v ?? '').replace(/\r\n|\n/g, '\r');
    this._chars = [...s].map((c) => ({ c, fmt: this._default.clone() }));
    this._invalidate();
  }
  get length(): number {
    return this._chars.length;
  }

  get htmlText(): string {
    return this.text; // the game only sets htmlText (timeline fields); reading it back gives the plain text
  }
  set htmlText(html: string) {
    this._chars = parseHtml(html, this._default);
    this._invalidate();
  }

  appendText(s: string): void {
    for (const c of s.replace(/\r\n|\n/g, '\r')) this._chars.push({ c, fmt: this._default.clone() });
    this._invalidate();
  }

  get defaultTextFormat(): TextFormat {
    return this._default.clone();
  }
  set defaultTextFormat(f: TextFormat) {
    const d = this._default.clone();
    d.mergeFrom(f);
    this._default = d;
  }

  /** Applies the set properties of `f` to the characters from `begin` up to (not including) `end`. */
  setTextFormat(f: TextFormat, begin = -1, end = -1): void {
    const [b, e] = this._range(begin, end);
    for (let i = b; i < e; i++) {
      const n = this._chars[i].fmt.clone();
      n.mergeFrom(f);
      this._chars[i].fmt = n;
    }
    this._invalidate();
  }

  /** The format of a range: each property that is the same over the whole range, null where it differs. */
  getTextFormat(begin = -1, end = -1): TextFormat {
    if (this._chars.length === 0) return this._default.clone();
    const [b, e] = this._range(begin, end);
    if (e <= b) return (this._chars[Math.min(b, this._chars.length - 1)]?.fmt ?? this._default).clone();
    const out = this._chars[b].fmt.clone();
    const rec = out as unknown as Record<string, unknown>;
    for (let i = b + 1; i < e; i++) {
      const f = this._chars[i].fmt as unknown as Record<string, unknown>;
      for (const k of Object.keys(rec)) if (rec[k] !== f[k]) rec[k] = null;
    }
    return out;
  }

  private _range(begin: number, end: number): [number, number] {
    const n = this._chars.length;
    if (begin < 0) return [0, n];
    const b = Math.min(begin, n);
    const e = end < 0 ? b + 1 : Math.min(end, n);
    return [b, Math.max(b, e)];
  }

  /** Sets the color of all the text and of the default format. */
  set textColor(c: number) {
    for (const ch of this._chars) {
      ch.fmt = ch.fmt.clone();
      ch.fmt.color = c;
    }
    this._default.color = c;
    this._invalidate();
  }
  get textColor(): number {
    return (this._chars[0]?.fmt ?? this._default).color ?? 0;
  }

  get embedFonts(): boolean {
    return this._embedFonts;
  }
  set embedFonts(v: boolean) {
    this._embedFonts = v;
    this._invalidate();
  }
  get wordWrap(): boolean {
    return this._wordWrap;
  }
  set wordWrap(v: boolean) {
    this._wordWrap = v;
    this._invalidate();
  }
  get autoSize(): string {
    return this._autoSize;
  }
  set autoSize(v: string) {
    this._autoSize = v;
    this._invalidate();
  }

  get textWidth(): number {
    this._layout();
    return this._textW;
  }
  get textHeight(): number {
    this._layout();
    return this._textH;
  }

  // --- layout ---------------------------------------------------------------------------------------------------

  private _invalidate(): void {
    this._dirty = true;
    pending.add(this);
    // Flash resizes an auto-sized field as soon as its text or settings change, so its position and size read
    // right after are already the new ones (and setting autoSize back to "none" keeps them).
    if (this._autoSize !== 'none') this._layout();
  }

  private _family(f: TextFormat): string | null {
    const name = f.font ?? 'Times New Roman';
    if (!this._embedFonts) return deviceFamily(name);
    return this._ownFonts.get(name) ?? embeddedFamilyByName(name);
  }

  private _style(f: TextFormat, family: string): TextStyle {
    return new TextStyle({
      fontFamily: family,
      fontSize: f.size ?? 12,
      fill: f.color ?? 0,
      fontWeight: f.bold ? 'bold' : 'normal',
      fontStyle: f.italic ? 'italic' : 'normal',
      letterSpacing: f.letterSpacing ?? 0,
      padding: 2,
    });
  }

  /** Lays out and redraws the text if it changed. @internal */
  _layout(): void {
    if (!this._dirty) return;
    this._dirty = false;
    for (const c of this._content.removeChildren()) c.destroy();

    // Paragraphs of runs (consecutive characters with the same format).
    const paragraphs: Run[][] = [[]];
    for (const ch of this._chars) {
      const para = paragraphs[paragraphs.length - 1];
      if (ch.c === '\r') {
        paragraphs.push([]);
        continue;
      }
      const last = para[para.length - 1];
      if (last && last.fmt.sameAs(ch.fmt)) last.text += ch.c;
      else para.push({ text: ch.c, fmt: ch.fmt });
    }

    const wrapWidth = this._boxW - 2 * GUTTER;
    interface Placed {
      text: string;
      fmt: TextFormat;
      family: string;
      width: number;
      ascent: number;
      descent: number;
    }
    const lines: {
      runs: Placed[];
      width: number;
      ascent: number;
      descent: number;
      leading: number;
      fmt: TextFormat;
    }[] = [];
    for (const para of paragraphs) {
      const first = para[0]?.fmt ?? this._default;
      let line: Placed[] = [];
      let lineW = 0;
      const flush = () => {
        const fmt = line[0]?.fmt ?? first;
        const metrics = line.length ? line : [this._measure(' ', fmt)].filter((p): p is Placed => p !== null);
        lines.push({
          runs: line,
          width: lineW,
          ascent: Math.max(0, ...metrics.map((r) => r.ascent)),
          descent: Math.max(0, ...metrics.map((r) => r.descent)),
          leading: Math.max(...(line.length ? line : [{ fmt }]).map((r) => r.fmt.leading ?? 0)),
          fmt: first,
        });
        line = [];
        lineW = 0;
      };
      for (const run of para) {
        const pieces = this._wordWrap ? run.text.split(/(?<= )/) : [run.text];
        for (const piece of pieces) {
          const m = this._measure(piece, run.fmt);
          if (!m) continue;
          if (this._wordWrap && lineW > 0 && lineW + m.width - trailingSpace(piece, m) > wrapWidth) flush();
          const prev = line[line.length - 1];
          if (prev && prev.fmt === m.fmt) {
            const joined = this._measure(prev.text + piece, run.fmt)!;
            line[line.length - 1] = joined;
            lineW += joined.width - prev.width;
          } else {
            line.push(m);
            lineW += m.width;
          }
        }
      }
      flush();
    }

    this._textW = Math.max(0, ...lines.map((l) => l.width));
    this._textH = lines.reduce(
      (h, l, i) => h + l.ascent + l.descent + (i < lines.length - 1 ? l.leading : 0),
      0,
    );

    if (this._autoSize !== 'none') {
      const w = this._wordWrap ? this._boxW : this._textW + 2 * GUTTER;
      const h = this._textH + 2 * GUTTER;
      if (!this._wordWrap) {
        // Flash moves the field itself, so `x` reads the new left edge (PowerBar places its infinity sign from
        // `x + width` right after setting "center"); the box keeps its offset inside the field.
        const dx =
          this._autoSize === 'center'
            ? (this._boxW - w) / 2
            : this._autoSize === 'right'
              ? this._boxW - w
              : 0;
        if (dx !== 0) {
          const m = this._getMatrix();
          m.tx += m.a * dx;
          m.ty += m.b * dx;
          this._setMatrix(m, true);
        }
        this._boxW = w;
      }
      this._boxH = h;
    }

    let y = this._boxY + GUTTER;
    for (const l of lines) {
      const align = l.fmt.align ?? 'left';
      const left = this._boxX + GUTTER + (l.fmt.leftMargin ?? 0) + (l.fmt.indent ?? 0);
      const right = this._boxX + this._boxW - GUTTER - (l.fmt.rightMargin ?? 0);
      let x = align === 'center' ? (left + right - l.width) / 2 : align === 'right' ? right - l.width : left;
      for (const r of l.runs) {
        const t = new Text({ text: r.text, style: this._style(r.fmt, r.family) });
        t.x = x;
        t.y = y + l.ascent - r.ascent;
        this._content.addChild(t);
        x += r.width;
      }
      y += l.ascent + l.descent + l.leading;
    }

    const g = this._frame;
    g.clear();
    if (this.background) g.rect(this._boxX, this._boxY, this._boxW, this._boxH).fill(this.backgroundColor);
    if (this.border)
      g.rect(this._boxX, this._boxY, this._boxW, this._boxH).stroke({ width: 1, color: this.borderColor });
    // Flash clips the text to the box.
    const mask = new PixiGraphics().rect(this._boxX, this._boxY, this._boxW, this._boxH).fill(0xffffff);
    this._content.addChild(mask);
    this._content.mask = mask;
  }

  private _measure(
    text: string,
    fmt: TextFormat,
  ): {
    text: string;
    fmt: TextFormat;
    family: string;
    width: number;
    ascent: number;
    descent: number;
  } | null {
    const family = this._family(fmt);
    if (family === null) return null; // embedded font missing: Flash draws nothing
    const style = this._style(fmt, family);
    const m = CanvasTextMetrics.measureText(text, style);
    return {
      text,
      fmt,
      family,
      width: m.width,
      ascent: m.fontProperties.ascent,
      descent: m.fontProperties.descent,
    };
  }
}

function trailingSpace(piece: string, m: { width: number; text: string }): number {
  if (!piece.endsWith(' ')) return 0;
  return m.width / Math.max(1, piece.length);
}

/** Flash's HTML subset: p, br, font (face, size, color, letterSpacing), b, i, u, textformat (leading, margins). */
export function parseHtml(html: string, base: TextFormat): { c: string; fmt: TextFormat }[] {
  const out: { c: string; fmt: TextFormat }[] = [];
  const stack: TextFormat[] = [base.clone()];
  let paragraphOpen = false;
  const top = () => stack[stack.length - 1];
  const push = (change: (f: TextFormat) => void) => {
    const f = top().clone();
    change(f);
    stack.push(f);
  };
  for (const tok of html.match(/<[^>]*>|[^<]+/g) ?? []) {
    if (!tok.startsWith('<')) {
      for (const c of decodeEntities(tok).replace(/\r\n|\n/g, '\r')) out.push({ c, fmt: top().clone() });
      continue;
    }
    const m = /^<\s*(\/?)\s*([a-zA-Z]+)([^>]*)>$/.exec(tok);
    if (!m) continue;
    const [, closing, rawName, rest] = m;
    const name = rawName.toLowerCase();
    const attrs = new Map<string, string>();
    for (const a of rest.matchAll(/([a-zA-Z]+)\s*=\s*("([^"]*)"|'([^']*)'|(\S+))/g))
      attrs.set(a[1].toLowerCase(), a[3] ?? a[4] ?? a[5] ?? '');
    if (name === 'br' && !closing) {
      out.push({ c: '\r', fmt: top().clone() });
      continue;
    }
    if (closing) {
      if (name === 'p') {
        paragraphOpen = false;
        out.push({ c: '\r', fmt: top().clone() });
      }
      if (stack.length > 1 && ['p', 'font', 'b', 'i', 'u', 'textformat'].includes(name)) stack.pop();
      continue;
    }
    switch (name) {
      case 'p':
        if (paragraphOpen) out.push({ c: '\r', fmt: top().clone() });
        paragraphOpen = true;
        push((f) => {
          const al = attrs.get('align');
          if (al) f.align = al.toLowerCase();
        });
        break;
      case 'font':
        push((f) => {
          const face = attrs.get('face');
          if (face) f.font = face;
          const size = attrs.get('size');
          if (size && Number.isFinite(Number(size))) f.size = Number(size);
          const color = attrs.get('color');
          if (color && /^#[0-9a-fA-F]{6}$/.test(color)) f.color = parseInt(color.slice(1), 16);
          const ls = attrs.get('letterspacing');
          if (ls && Number.isFinite(Number(ls))) f.letterSpacing = Number(ls);
          const k = attrs.get('kerning');
          if (k !== undefined) f.kerning = k === '1' || k === 'true';
        });
        break;
      case 'b':
        push((f) => (f.bold = true));
        break;
      case 'i':
        push((f) => (f.italic = true));
        break;
      case 'u':
        push((f) => (f.underline = true));
        break;
      case 'textformat':
        push((f) => {
          for (const [k, prop] of [
            ['leading', 'leading'],
            ['leftmargin', 'leftMargin'],
            ['rightmargin', 'rightMargin'],
            ['indent', 'indent'],
          ] as const) {
            const v = attrs.get(k);
            if (v !== undefined && Number.isFinite(Number(v))) f[prop] = Number(v);
          }
        });
        break;
    }
  }
  // Flash does not keep the line break of the last closing </p>.
  if (out.length && out[out.length - 1].c === '\r') out.pop();
  return out;
}

function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos|nbsp);/g, (_, e: string) => {
    if (e[0] === '#')
      return String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }[e] ?? '';
  });
}
