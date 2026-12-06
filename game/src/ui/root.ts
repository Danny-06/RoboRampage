// The layer for the page's own additions drawn in the game (docs/deviations.md DV6 to DV10): the menu's DEBUG LEVEL
// and SETTINGS, the settings box, the cheat button and menu, the badge, MAIN MENU on the pause screen and the
// high-score box. They are display objects on the game's own stage, drawn with the game's renderer and font,
// instead of page HTML laid over the canvas.
//
// One sprite, kept as the stage's top child. It takes no mouse events itself, so a click on an empty part of it
// reaches the game. A click on one of its widgets is the widget's: mouseDown, click and mouseWheel stop at this
// layer, so they do not reach the stage, where the game fires (InputManager), resumes from pause (GameWrapper) and
// scrolls weapons. mouseUp goes on, so a press that began on the game still ends there.
//
// `window.__rrUi` lists the named widgets with their text and stage rectangle: the smoke tests find what to click
// with it, as they found the HTML buttons by role before.
import type { DisplayObject } from '../flash/display/DisplayObject';
import { Sprite } from '../flash/display/Sprite';
import type { Stage } from '../flash/display/Stage';
import type { Event } from '../flash/events/Event';
import { MouseEvent } from '../flash/events/MouseEvent';
import type { Player } from '../runtime/player';

let stage: Stage | null = null;
let canvas: HTMLCanvasElement | null = null;
let root: Sprite | null = null;
const frameHooks = new Set<() => void>();

interface Named {
  obj: DisplayObject;
  text: () => string;
  /** Extra state the tests read (a switch's on/off). */
  state?: () => unknown;
}
const named = new Map<string, Named>();

/** A widget as the smoke tests see it (stage pixels). */
export interface UiWidgetInfo {
  name: string;
  text: string;
  visible: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  state?: unknown;
}

/** Puts the layer on the player's stage. Call once, after the game has started. */
export function attachUi(player: Player): void {
  if (root) return;
  stage = player.stage;
  canvas = player.canvas;
  root = new Sprite();
  root.name = 'pageAdditions';
  root.mouseEnabled = false;
  const keep = (e: Event) => e.stopPropagation();
  for (const type of [MouseEvent.MOUSE_DOWN, MouseEvent.CLICK, MouseEvent.MOUSE_WHEEL]) {
    root.addEventListener(type, keep);
  }
  stage.addChild(root);
  const before = player.onRender;
  player.onRender = () => {
    before?.();
    keepOnTop();
    for (const fn of [...frameHooks]) fn();
  };
  (window as unknown as { __rrUi?: unknown }).__rrUi = { widgets: uiWidgets };
}

/** The layer, or null before attachUi (unit tests). */
export function uiRoot(): Sprite | null {
  return root;
}

/** The stage the layer is on, or null before attachUi. */
export function uiStage(): Stage | null {
  return stage;
}

/** The page's canvas, or null before attachUi (the name field puts its hidden input over it). */
export function uiCanvas(): HTMLCanvasElement | null {
  return canvas;
}

/** Runs `fn` after every rendered frame; returns a function that stops it. */
export function onUiFrame(fn: () => void): () => void {
  frameHooks.add(fn);
  return () => frameHooks.delete(fn);
}

/** Names a widget for `window.__rrUi` (the smoke tests). A later widget with the same name replaces it. */
export function nameWidget(
  name: string,
  obj: DisplayObject,
  text: () => string,
  state?: () => unknown,
): void {
  named.set(name, { obj, text, state });
}

function keepOnTop(): void {
  if (!stage || !root) return;
  if (stage.numChildren > 0 && stage.getChildAt(stage.numChildren - 1) !== root) stage.addChild(root);
}

/** Whether `o` is on the stage and it and every parent is visible. */
export function shown(o: DisplayObject): boolean {
  if (!o.stage) return false;
  for (let p: DisplayObject | null = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

function uiWidgets(): UiWidgetInfo[] {
  const out: UiWidgetInfo[] = [];
  for (const [name, w] of named) {
    const visible = shown(w.obj);
    const r = visible && stage ? w.obj.getBounds(stage) : null;
    out.push({
      name,
      text: w.text(),
      visible,
      x: r?.x ?? 0,
      y: r?.y ?? 0,
      width: r?.width ?? 0,
      height: r?.height ?? 0,
      ...(w.state ? { state: w.state() } : {}),
    });
  }
  return out;
}
