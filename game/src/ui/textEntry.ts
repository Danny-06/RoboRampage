// A text field drawn in the game (the high-score box's name), typed into through an invisible page input.
//
// The game's runtime has no editable text field, and the browser's own input gives typing everything players expect
// (the keyboard layout, accents and input methods, paste, a phone's keyboard). So the input is real but transparent,
// laid over the drawn field, and the drawing shows its text, caret and selection every frame. Keys typed into it stay
// out of the game, which listens on the window. A click on the drawn field focuses it.
import { Sprite } from '../flash/display/Sprite';
import { MouseEvent } from '../flash/events/MouseEvent';
import type { TextField } from '../flash/text/TextField';
import { onUiFrame, shown, uiCanvas, uiStage } from './root';
import { GOLD, roundRect, text, WHITE } from './widgets';

export interface TextEntryOptions {
  width: number;
  height: number;
  size: number;
  maxLength: number;
  value: string;
  /** Enter. */
  onEnter: () => void;
}

export class TextEntry extends Sprite {
  readonly input: HTMLInputElement;
  private readonly shown_: TextField;
  private readonly measure: TextField;
  private readonly marks = new Sprite();
  private readonly stopFrame: () => void;
  private lastKey = '';

  constructor(private readonly o: TextEntryOptions) {
    super();
    roundRect(this.graphics, 0, 0, o.width, o.height, 4, 0x0c0c0b, 1, { width: 2, color: GOLD });
    this.marks.mouseEnabled = false;
    this.addChild(this.marks);
    this.shown_ = text('', { size: o.size, color: WHITE });
    this.measure = text('', { size: o.size });
    this.addChild(this.shown_);
    this.addEventListener(MouseEvent.CLICK, () => this.focus());

    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = o.maxLength;
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.value = o.value;
    input.setAttribute('aria-label', 'Your name (optional)');
    input.dataset.uiInput = 'name';
    Object.assign(input.style, {
      position: 'fixed',
      opacity: '0',
      border: '0',
      padding: '0',
      margin: '0',
      background: 'transparent',
      color: 'transparent',
      caretColor: 'transparent',
      outline: 'none',
      pointerEvents: 'none',
      zIndex: '5',
    });
    const keep = (e: Event) => e.stopPropagation();
    for (const type of ['keydown', 'keyup', 'keypress']) input.addEventListener(type, keep);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        o.onEnter();
      }
    });
    document.body.append(input);
    this.input = input;
    this.stopFrame = onUiFrame(() => this.update());
  }

  get value(): string {
    return this.input.value;
  }

  /** Focuses the input and selects its text, so typing replaces the name already there. */
  focus(selectAll = false): void {
    this.input.focus({ preventScroll: true });
    if (selectAll) this.input.select();
  }

  /** Removes the input from the page. */
  destroy(): void {
    this.stopFrame();
    this.input.remove();
  }

  private widthOf(s: string): number {
    this.measure.text = s;
    return this.measure.textWidth;
  }

  private update(): void {
    const input = this.input;
    // The input sits over the drawn field, so a phone shows its keyboard there.
    const stage = uiStage();
    const canvas = uiCanvas();
    if (stage && canvas && shown(this)) {
      const r = canvas.getBoundingClientRect();
      const k = r.width / stage.stageWidth;
      const b = this.getBounds(stage);
      Object.assign(input.style, {
        left: `${r.left + b.x * k}px`,
        top: `${r.top + b.y * k}px`,
        width: `${b.width * k}px`,
        height: `${b.height * k}px`,
        fontSize: `${this.o.size * k}px`,
      });
    }
    const value = input.value;
    const focused = document.activeElement === input;
    const start = input.selectionStart ?? value.length;
    const end = input.selectionEnd ?? value.length;
    const key = `${value}|${start}|${end}|${focused}|${Math.floor(performance.now() / 530) % 2}`;
    if (key === this.lastKey) return;
    this.lastKey = key;
    if (this.shown_.text !== value) this.shown_.text = value;
    const w = this.widthOf(value);
    const left = Math.round((this.o.width - w) / 2);
    this.shown_.x = left - 2;
    this.shown_.y = Math.round((this.o.height - this.shown_.height) / 2) + 2;
    const g = this.marks.graphics;
    g.clear();
    if (!focused) return;
    const top = 7;
    const bottom = this.o.height - 7;
    if (start !== end) {
      const a = left + this.widthOf(value.slice(0, start));
      const b = left + this.widthOf(value.slice(0, end));
      g.beginFill(0x3d6fb0, 0.85);
      g.drawRect(a, top, Math.max(2, b - a), bottom - top);
      g.endFill();
    } else if (Math.floor(performance.now() / 530) % 2 === 0) {
      const x = left + this.widthOf(value.slice(0, start));
      g.beginFill(WHITE);
      g.drawRect(x, top, 2, bottom - top);
      g.endFill();
    }
  }
}
