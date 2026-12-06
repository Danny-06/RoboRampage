// Browser input to Flash events. Events are collected as they come and delivered at the start of the next tick
// (step 1 of the frame sequence, docs/architecture.md), so game code always sees them at the same point.
//
// Keys: Flash's keyCode is the Windows virtual-key code; the browser's legacy keyCode has the same values for the
// keys the game reads (letters, digits, arrows, space, shift, control, delete, page down), with `code` as a
// fallback. Held keys repeat their keyDown, as in Flash. Keys the game uses are kept from scrolling the page.
// Pointer: positions in stage pixels (the canvas may be scaled by CSS); a release outside the canvas still ends
// a press that started on it. A right click opens no browser menu over the canvas.
// Focus (an option, the test level's): the game takes no input while the canvas does not have the focus, and the
// click that gives it the focus is not passed on. Keys and a press held when the focus goes are released then.
import { KeyboardEvent as FlashKeyboardEvent } from '../flash/events/KeyboardEvent';
import type { Stage } from '../flash/display/Stage';
import { unlockAudio } from './audio/audio';

type Pending = (stage: Stage) => void;
const queue: Pending[] = [];

/** Keys whose browser default (scrolling, focus moves) is stopped. */
const KEEP = new Set([32, 33, 34, 35, 36, 37, 38, 39, 40, 9]);

const CODE_FALLBACK: Record<string, number> = {
  Space: 32,
  ArrowLeft: 37,
  ArrowUp: 38,
  ArrowRight: 39,
  ArrowDown: 40,
  ShiftLeft: 16,
  ShiftRight: 16,
  ControlLeft: 17,
  ControlRight: 17,
  Delete: 46,
  PageDown: 34,
  PageUp: 33,
  Enter: 13,
  Escape: 27,
};

/** The Flash keyCode of a browser key event. */
export function flashKeyCode(e: Pick<KeyboardEvent, 'keyCode' | 'code'>): number {
  if (e.keyCode) return e.keyCode;
  const m = /^Key([A-Z])$/.exec(e.code) ?? /^Digit([0-9])$/.exec(e.code);
  if (m) return m[1].charCodeAt(0);
  return CODE_FALLBACK[e.code] ?? 0;
}

/** The Flash charCode: the character typed, 0 for keys that type none. */
export function flashCharCode(e: Pick<KeyboardEvent, 'key'>): number {
  return e.key.length === 1 ? e.key.charCodeAt(0) : e.key === 'Enter' ? 13 : 0;
}

export interface InputOptions {
  /**
   * Input reaches the game only while the canvas has the focus (and the page has it): a click on the canvas gives
   * it the focus and goes no further. The canvas says which in `data-focused`.
   */
  requireFocus?: boolean;
}

/** Starts listening on the canvas and the window. Returns a function that stops it. */
export function attachInput(
  canvas: HTMLCanvasElement,
  stageSize: () => { width: number; height: number },
  options: InputOptions = {},
): () => void {
  const toStage = (e: MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    const { width, height } = stageSize();
    return { x: ((e.clientX - r.left) * width) / r.width, y: ((e.clientY - r.top) * height) / r.height };
  };
  const requireFocus = options.requireFocus ?? false;
  // A text field drawn in the game (src/ui/textEntry.ts, the high-score box's name) is typed into through a page
  // input: while it has the focus the game counts as focused, so the box's buttons take the first click. Its keys stop
  // at the input and never reach the game.
  const focused = () =>
    !requireFocus ||
    ((document.activeElement === canvas ||
      (document.activeElement instanceof HTMLElement &&
        document.activeElement.dataset.uiInput !== undefined)) &&
      document.hasFocus());
  let pressed = false;
  let lastPointer = { x: 0, y: 0 };
  /** Keys down, by Flash keyCode: released if the focus goes while they are held. */
  const held = new Map<number, { char: number; shiftKey: boolean; ctrlKey: boolean; altKey: boolean }>();
  const onMove = (e: PointerEvent) => {
    if (!focused()) return;
    const p = toStage(e);
    lastPointer = p;
    queue.push((s) => s._pointerMove(p.x, p.y));
  };
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    unlockAudio();
    if (!focused()) {
      // This click only gives the game the focus.
      canvas.focus();
      e.preventDefault();
      return;
    }
    pressed = true;
    const p = toStage(e);
    lastPointer = p;
    queue.push((s) => s._pointerDown(p.x, p.y));
    e.preventDefault();
  };
  const onUp = (e: PointerEvent) => {
    if (e.button !== 0 || !pressed) return;
    pressed = false;
    const p = toStage(e);
    queue.push((s) => s._pointerUp(p.x, p.y));
  };
  // Flash on Windows reports a wheel notch as delta 3 (lines, positive away from the user). Browsers report
  // pixels, lines or pages depending on device and settings, so only the direction is taken: every wheel event
  // becomes one Flash event of delta +3 or -3. The game reads only the sign (MouseScrollDispatcher).
  const onWheel = (e: WheelEvent) => {
    if (!focused()) return;
    e.preventDefault();
    if (e.deltaY === 0) return;
    const delta = e.deltaY < 0 ? 3 : -3;
    const p = toStage(e);
    queue.push((s) => s._pointerWheel(p.x, p.y, delta));
  };
  const onKey = (e: KeyboardEvent) => {
    if (!focused()) return;
    unlockAudio();
    const code = flashKeyCode(e);
    if (KEEP.has(code)) e.preventDefault();
    const type = e.type === 'keydown' ? FlashKeyboardEvent.KEY_DOWN : FlashKeyboardEvent.KEY_UP;
    const char = flashCharCode(e);
    const { shiftKey, ctrlKey, altKey } = e;
    if (type === FlashKeyboardEvent.KEY_DOWN) held.set(code, { char, shiftKey, ctrlKey, altKey });
    else held.delete(code);
    queue.push((s) => s._key(type, code, char, shiftKey, ctrlKey, altKey));
  };
  // When the focus goes, what is held is let go, so RoboMe does not keep running or firing.
  let wasFocused = focused();
  const onFocusChange = () => {
    const now = focused();
    canvas.dataset.focused = String(now);
    if (now === wasFocused) return;
    wasFocused = now;
    if (now) return;
    for (const [code, k] of held) {
      queue.push((s) => s._key(FlashKeyboardEvent.KEY_UP, code, k.char, k.shiftKey, k.ctrlKey, k.altKey));
    }
    held.clear();
    if (pressed) {
      pressed = false;
      const p = lastPointer;
      queue.push((s) => s._pointerUp(p.x, p.y));
    }
  };
  if (requireFocus) {
    if (canvas.tabIndex < 0) canvas.tabIndex = 0;
    canvas.dataset.focused = String(wasFocused);
    // Any focus move on the page: to the canvas, away from it, or to an in-game text field's input.
    document.addEventListener('focusin', onFocusChange);
    document.addEventListener('focusout', onFocusChange);
    window.addEventListener('focus', onFocusChange);
    window.addEventListener('blur', onFocusChange);
  }
  // No browser menu on a right click over the game (the Flash player showed its own short menu there).
  const onContextMenu = (e: Event) => e.preventDefault();
  canvas.addEventListener('contextmenu', onContextMenu);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  return () => {
    canvas.removeEventListener('contextmenu', onContextMenu);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('wheel', onWheel);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('keyup', onKey);
    document.removeEventListener('focusin', onFocusChange);
    document.removeEventListener('focusout', onFocusChange);
    window.removeEventListener('focus', onFocusChange);
    window.removeEventListener('blur', onFocusChange);
  };
}

/** Delivers the input collected since the last tick, in order. */
export function deliverInput(stage: Stage): void {
  for (const fn of queue.splice(0)) fn(stage);
}
