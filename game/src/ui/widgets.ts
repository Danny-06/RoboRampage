// Widgets for the page's additions drawn in the game (root.ts): text in the game's HUD font, buttons, switches and
// panels, all built from the game's own display classes (Sprite, Graphics, TextField, SimpleButton). Buttons are
// SimpleButtons, so the stage gives them their over and down states and the hand cursor, as the game's own buttons.
//
// The look follows what the HTML versions had: dark panels with a gold border and a yellow title, green action
// buttons, the yellow cheat button and badge, and the HUD's white text with a black outline.
import type { DisplayObject } from '../flash/display/DisplayObject';
import type { Graphics } from '../flash/display/Graphics';
import { SimpleButton } from '../flash/display/SimpleButton';
import { Sprite } from '../flash/display/Sprite';
import { MouseEvent } from '../flash/events/MouseEvent';
import { GlowFilter } from '../flash/filters/GlowFilter';
import { TextField } from '../flash/text/TextField';
import { TextFormat } from '../flash/text/TextFormat';

/** The HUD's embedded font (QTypeSquare), registered under its SWF name. */
export const GAME_FONT = 'f0';
/** Flash's device sans-serif, for the small notes. */
export const NOTE_FONT = '_sans';

export const YELLOW = 0xffcc33;
export const GOLD = 0xb88a2a;
export const GOLD_DARK = 0x5b4a26;
export const PANEL = 0x14120f;
export const WHITE = 0xffffff;

type ButtonState = 'up' | 'over' | 'down';

export interface TextOptions {
  size: number;
  color?: number;
  font?: string;
  align?: 'left' | 'center' | 'right';
  /** A fixed box width; the text is aligned in it. Without it the box fits the text. */
  width?: number;
  /** Wraps at `width`. */
  wrap?: boolean;
  letterSpacing?: number;
  /** Extra space between lines (negative: closer). */
  leading?: number;
  /** A black outline, as the HUD's text has. */
  outline?: boolean;
}

/** A text field that takes no mouse events, in the HUD font unless told otherwise. */
export function text(s: string, o: TextOptions): TextField {
  const t = new TextField();
  const font = o.font ?? GAME_FONT;
  t.embedFonts = font !== NOTE_FONT;
  t.selectable = false;
  t.mouseEnabled = false;
  const f = new TextFormat();
  f.font = font;
  f.size = o.size;
  f.color = o.color ?? WHITE;
  f.align = o.align ?? 'left';
  if (o.letterSpacing !== undefined) f.letterSpacing = o.letterSpacing;
  if (o.leading !== undefined) f.leading = o.leading;
  t.defaultTextFormat = f;
  if (o.width !== undefined) {
    t.width = o.width;
    t.wordWrap = !!o.wrap;
    t.multiline = !!o.wrap;
    if (o.wrap) t.autoSize = 'left';
    else t.height = Math.ceil(o.size * 1.35) + 4;
  } else {
    t.autoSize = 'left';
  }
  t.text = s;
  if (o.outline) t.filters = [new GlowFilter(0x000000, 1, 3, 3, 10, 1)];
  return t;
}

/** Sets a text field's text, keeping its format. */
export function setText(t: TextField, s: string): void {
  t.text = s;
}

/** A sprite with a drawing in it, taking no mouse events. */
export function shape(draw: (g: Graphics) => void): Sprite {
  const s = new Sprite();
  s.mouseEnabled = false;
  draw(s.graphics);
  return s;
}

/** A rounded rectangle with an optional border. */
export function roundRect(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: number,
  fillAlpha = 1,
  border?: { width: number; color: number; alpha?: number },
): void {
  if (border) g.lineStyle(border.width, border.color, border.alpha ?? 1);
  else g.lineStyle();
  g.beginFill(fill, fillAlpha);
  g.drawRoundRect(x, y, w, h, r * 2);
  g.endFill();
  g.lineStyle();
}

/** `a` to `b` by `k` (0..1), per channel. */
function mix(a: number, b: number, k: number): number {
  const ch = (shift: number) => {
    const va = (a >> shift) & 0xff;
    const vb = (b >> shift) & 0xff;
    return Math.round(va + (vb - va) * k) << shift;
  };
  return ch(16) | ch(8) | ch(0);
}

/**
 * A top-to-bottom gradient in a rectangle with rounded top corners (and bottom ones, unless `roundBottom` is false),
 * drawn as thin bands: the runtime's Graphics has no gradient fill.
 */
export function gradientRect(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  top: number,
  bottom: number,
  roundBottom = true,
): void {
  g.lineStyle();
  const steps = Math.max(2, Math.min(40, Math.round(h / 6)));
  const band = h / steps;
  const end = roundBottom ? y + h - r : y + h;
  if (roundBottom) {
    g.beginFill(bottom);
    g.drawRoundRect(x, y, w, h, r * 2);
    g.endFill();
  }
  for (let k = 0; k < steps; k++) {
    const y0 = y + k * band;
    const y1 = Math.min(end, y0 + band + 0.5);
    if (y1 <= y0) break;
    g.beginFill(mix(top, bottom, k / (steps - 1)));
    if (k === 0) g.drawRoundRect(x, y0, w, Math.min(h, Math.max(band + 0.5, r * 2)), r * 2);
    else g.drawRect(x, y0, w, y1 - y0);
    g.endFill();
  }
}

/**
 * A SimpleButton whose three states come from `build` (called once per state: each state needs its own display
 * objects), hit-tested on its whole `width` x `height` box. The down state sits 1 pixel lower.
 */
export function button(
  width: number,
  height: number,
  build: (state: ButtonState) => DisplayObject[],
  onClick: () => void,
): SimpleButton {
  const make = (state: ButtonState) => {
    const s = new Sprite();
    for (const o of build(state)) s.addChild(o);
    if (state === 'down') s.y = 1;
    return s;
  };
  const hit = shape((g) => {
    g.beginFill(0, 1);
    g.drawRect(0, 0, width, height);
    g.endFill();
  });
  const b = new SimpleButton(make('up'), make('over'), make('down'), hit);
  b.addEventListener(MouseEvent.CLICK, () => onClick());
  return b;
}

/** Rebuilds a button's states (a switch that changed, a label that changed). */
export function rebuild(b: SimpleButton, build: (state: ButtonState) => DisplayObject[]): void {
  const make = (state: ButtonState) => {
    const s = new Sprite();
    for (const o of build(state)) s.addChild(o);
    if (state === 'down') s.y = 1;
    return s;
  };
  b.upState = make('up');
  b.overState = make('over');
  b.downState = make('down');
}

/** A label centred in a box of the given size. */
function centred(
  s: string,
  width: number,
  height: number,
  size: number,
  color: number,
  outline = false,
): TextField {
  const t = text(s, { size, color, width, align: 'center', outline });
  t.y = Math.round((height - t.height) / 2) + 1;
  return t;
}

/** Lighter by `k` (0..1) towards white. */
function lighten(c: number, k: number): number {
  const ch = (shift: number) => {
    const v = (c >> shift) & 0xff;
    return Math.round(v + (255 - v) * k) << shift;
  };
  return ch(16) | ch(8) | ch(0);
}

/** A face with a top highlight: a flat colour, a lighter upper half and a dark border. */
function face(
  g: Graphics,
  w: number,
  h: number,
  r: number,
  base: number,
  border: number,
  state: ButtonState,
  borderWidth = 1,
): void {
  const c = state === 'up' ? base : lighten(base, 0.14);
  roundRect(g, 0, 0, w, h, r, c, 1, { width: borderWidth, color: border });
  g.beginFill(0xffffff, 0.14);
  g.drawRoundRect(borderWidth, borderWidth, w - borderWidth * 2, h / 2 - borderWidth, r * 1.6);
  g.endFill();
}

/** A green action button (the panels' Fill health, Max weapons; the high-score box's SAVE and CLOSE). */
export function actionButton(
  label: string,
  width: number,
  height: number,
  size: number,
  onClick: () => void,
): SimpleButton {
  return button(
    width,
    height,
    (state) => [
      shape((g) => face(g, width, height, 5, 0x3f7f22, 0x142b08, state)),
      centred(label, width, height, size, WHITE, true),
    ],
    onClick,
  );
}

/** The yellow CHEATS button. */
export function cheatButton(label: string, width: number, height: number, onClick: () => void): SimpleButton {
  return button(
    width,
    height,
    (state) => [
      shape((g) => face(g, width, height, 6, 0xf0bd2e, 0x000000, state, 2)),
      centred(label, width, height, 16, 0x1a0d00),
    ],
    onClick,
  );
}

/** White text in an outlined pill, as the PAUSED screen's own white text (MAIN MENU). Filled white when pointed at. */
export function pillButton(label: string, width: number, height: number, onClick: () => void): SimpleButton {
  return button(
    width,
    height,
    (state) => [
      shape((g) =>
        state === 'up'
          ? roundRect(g, 0, 0, width, height, height / 2, 0x000000, 0.35, {
              width: 2,
              color: WHITE,
              alpha: 0.85,
            })
          : roundRect(g, 0, 0, width, height, height / 2, WHITE, 1, { width: 2, color: WHITE }),
      ),
      centred(label, width, height, 20, state === 'up' ? WHITE : 0x1a1712),
    ],
    onClick,
  );
}

/** A close button: an X, outlined when pointed at. */
export function closeButton(onClick: () => void): SimpleButton {
  const size = 24;
  return button(
    size,
    size,
    (state) => [
      shape((g) => {
        if (state !== 'up') roundRect(g, 0, 0, size, size, 5, 0xffffff, 0.06, { width: 1, color: GOLD_DARK });
        g.lineStyle(2, state === 'up' ? 0xd8d2c4 : WHITE, 1, false, 'normal', 'round');
        g.moveTo(7.5, 7.5);
        g.lineTo(size - 7.5, size - 7.5);
        g.moveTo(size - 7.5, 7.5);
        g.lineTo(7.5, size - 7.5);
        g.lineStyle();
      }),
    ],
    onClick,
  );
}

/** A switch row: the label at the left, the switch at the right; a click anywhere on the row flips it. */
export function switchRow(
  label: string,
  width: number,
  get: () => boolean,
  set: (on: boolean) => void,
): SimpleButton {
  const height = 22;
  // The HUD font is wide: a long label gets smaller until it clears the switch.
  let size = 15;
  while (size > 11 && text(label, { size, letterSpacing: 0.5 }).textWidth > width - 34 - 14) size--;
  const build = (state: ButtonState) => {
    const on = get();
    const t = text(label, { size, color: state === 'up' ? WHITE : 0xfff2c8, letterSpacing: 0.5 });
    t.y = Math.round((height - t.height) / 2) + 1;
    const sw = shape((g) => {
      const x = width - 34;
      const y = (height - 18) / 2;
      roundRect(g, x, y, 34, 18, 9, on ? 0x5aa02c : 0x4a4740);
      g.beginFill(on ? WHITE : 0xd8d2c4);
      g.drawCircle(x + (on ? 25 : 9), y + 9, 7);
      g.endFill();
    });
    return [t, sw];
  };
  const b = button(width, height, build, () => {
    set(!get());
    rebuild(b, build);
  });
  return b;
}

/** A panel: a title bar with a close button, and a body that `add` lays out top to bottom. `finish` draws it. */
export class Panel extends Sprite {
  static readonly HEAD = 36;
  static readonly PAD_X = 14;
  readonly innerWidth: number;
  private readonly bg = new Sprite();
  private readonly content = new Sprite();
  private y0 = Panel.HEAD + 11;

  constructor(
    title: string,
    readonly panelWidth: number,
    onClose: () => void,
  ) {
    super();
    this.innerWidth = panelWidth - Panel.PAD_X * 2;
    this.addChild(this.bg);
    this.addChild(this.content);
    const t = text(title.toUpperCase(), { size: 20, color: YELLOW, letterSpacing: 1, outline: true });
    t.x = Panel.PAD_X;
    t.y = Math.round((Panel.HEAD - t.height) / 2) + 2;
    this.content.addChild(t);
    const close = closeButton(onClose);
    close.x = panelWidth - 8 - 24;
    close.y = Math.round((Panel.HEAD - 24) / 2);
    this.content.addChild(close);
    this.closeButton = close;
  }

  readonly closeButton: SimpleButton;

  /** Adds `o` under what is there, `gap` pixels below it, at the body's left edge (or `x`). */
  add(o: DisplayObject, gap = 9, x = Panel.PAD_X): DisplayObject {
    o.x = x;
    o.y = this.y0;
    this.content.addChild(o);
    this.y0 += o.height + gap;
    return o;
  }

  /** A section heading: a line and small gold capitals. */
  section(title: string): void {
    this.y0 += 2;
    const line = shape((g) => {
      g.beginFill(0x3a352a);
      g.drawRect(0, 0, this.innerWidth, 1);
      g.endFill();
    });
    this.add(line, 8);
    this.add(text(title, { size: 13, color: 0xc9a14a, letterSpacing: 1 }), 6);
  }

  /** A small note in the device font. */
  note(s: string): void {
    this.add(text(s, { size: 12, color: 0xa9a39a, font: NOTE_FONT, width: this.innerWidth, wrap: true }), 6);
  }

  /** Draws the panel for what was added; returns its height. */
  finish(): number {
    const h = Math.ceil(this.y0 + 4);
    const g = this.bg.graphics;
    g.clear();
    // A soft shadow, then the panel, its title bar and the line under it.
    roundRect(g, 3, 6, this.panelWidth, h, 9, 0x000000, 0.35);
    roundRect(g, 0, 0, this.panelWidth, h, 8, PANEL, 0.97, { width: 2, color: GOLD });
    gradientRect(g, 1, 1, this.panelWidth - 2, Panel.HEAD - 1, 7, 0x3a3324, 0x24201a, false);
    g.beginFill(GOLD_DARK);
    g.drawRect(1, Panel.HEAD, this.panelWidth - 2, 1);
    g.endFill();
    this.panelHeight = h;
    return h;
  }

  panelHeight = 0;
}

/**
 * A sprite that takes the mouse over its whole box, so a click on it does not reach what is under it (a modal's
 * backdrop, a panel's background). `onClick` runs on a click.
 */
export function blocker(width: number, height: number, alpha: number, onClick?: () => void): Sprite {
  const s = new Sprite();
  s.graphics.beginFill(0x000000, alpha);
  s.graphics.drawRect(0, 0, width, height);
  s.graphics.endFill();
  if (onClick) s.addEventListener(MouseEvent.CLICK, () => onClick());
  return s;
}

/** A medal: a gold disc with a star when earned, a dim grey one when not (the awards list and banner). */
export function drawMedal(g: Graphics, cx: number, cy: number, r: number, earned: boolean): void {
  g.lineStyle(2, earned ? 0x7a5410 : 0x2c2a26);
  g.beginFill(earned ? 0xf2b632 : 0x4a4740);
  g.drawCircle(cx, cy, r);
  g.endFill();
  g.lineStyle();
  g.beginFill(earned ? 0xffe28a : 0x5c5850, 0.9);
  g.drawCircle(cx, cy, r * 0.72);
  g.endFill();
  // A five-pointed star.
  g.beginFill(earned ? 0xb5780f : 0x3a3833);
  const outer = r * 0.58;
  const inner = outer * 0.45;
  for (let i = 0; i <= 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? outer : inner;
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.endFill();
}
