// The high-score box: the local stand-in for the portal's box (docs/deviations.md DV6). In the original the portal
// loads its own box from the web over the game's `Highscores` screen, which shows the "PREPARING" graphic underneath;
// when the box closes, the services dispatch HighscoreEvent.CLOSE and the game goes back to the main menu.
//
// It is drawn in the game, on the page additions' layer (src/ui), in the HUD's font. Two views:
// - save: the score just reached and a name field (optional, the last name typed already in it, selected); SAVE or
//   Enter adds the score, with or without a name, and shows the table;
// - table: the top ten with name, height and date, the new score highlighted (and shown under the ten when it is
//   below them); CLOSE (or Enter, Space, Escape) goes back.
// While it is open it covers the stage, so clicks under it do not reach the game.
import { Sprite } from '../flash/display/Sprite';
import type { TextField } from '../flash/text/TextField';
import { nameWidget, uiRoot, uiStage } from '../ui/root';
import { TextEntry } from '../ui/textEntry';
import {
  actionButton,
  blocker,
  GOLD,
  gradientRect,
  roundRect,
  shape,
  text,
  WHITE,
  YELLOW,
} from '../ui/widgets';
import {
  MAX_NAME_LENGTH,
  SHOWN,
  addHighscore,
  lastName,
  loadHighscores,
  type HighscoreEntry,
} from './highscores';

const BOX = { x: 60, y: 50, width: 480, height: 500 };
const PAD = 24;
const ROW_HIGHLIGHT = 0x5aa02c;

let open: { close: () => void } | null = null;

export interface HighscoreBoxOptions {
  /** Called once when the box closes. */
  onClose: () => void;
  /** A line under the title (DV8: why a game saved no score). */
  notice?: string;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatScore(score: number): string {
  return `${Math.round(score)} ft`;
}

/** Every text in `o`, in order (the smoke tests read the box's words). */
function textsIn(o: Sprite): string {
  const out: string[] = [];
  const walk = (s: Sprite) => {
    for (let i = 0; i < s.numChildren; i++) {
      const c = s.getChildAt(i);
      if (c instanceof Sprite) walk(c);
      else if ('text' in c && typeof (c as TextField).text === 'string') out.push((c as TextField).text);
    }
  };
  walk(o);
  return out.join(' ');
}

/** Shortens `t`'s text with "..." until it fits `width`. */
function fit(t: TextField, width: number): void {
  if (t.textWidth <= width) return;
  let s = t.text;
  while (s.length > 1 && t.textWidth > width) {
    s = s.slice(0, -1);
    t.text = `${s.trimEnd()}...`;
  }
}

/** Shows the table, or first the name field when `score` is given. Replaces a box that is already open. */
export function showHighscoreBox(score: number | null, options: HighscoreBoxOptions): void {
  open?.close();
  const root = uiRoot();
  const stage = uiStage();
  if (!root || !stage) {
    // No game on the page (unit tests): nothing to show.
    options.onClose();
    return;
  }

  const layer = new Sprite();
  layer.name = 'highscoreBox';
  layer.addChild(blocker(stage.stageWidth, stage.stageHeight, 0));
  const panel = new Sprite();
  panel.x = BOX.x;
  panel.y = BOX.y;
  // A soft shadow, the panel with a lighter top, and its gold border.
  const back = shape((g) => {
    roundRect(g, 4, 7, BOX.width, BOX.height, 11, 0x000000, 0.45);
    gradientRect(g, 0, 0, BOX.width, BOX.height, 10, 0x282622, 0x12110f);
    roundRect(g, 0, 0, BOX.width, BOX.height, 10, 0, 0, { width: 3, color: GOLD });
  });
  // The panel's background takes the clicks on it.
  back.mouseEnabled = true;
  panel.addChild(back);
  layer.addChild(panel);
  const inner = BOX.width - PAD * 2;

  const title = text('HIGH SCORES', {
    size: 40,
    color: YELLOW,
    width: BOX.width,
    align: 'center',
    outline: true,
  });
  title.y = 16;
  panel.addChild(title);
  let top = title.y + title.height + 4;
  if (options.notice) {
    const notice = text(options.notice, { size: 18, color: 0xff8a5a, width: BOX.width, align: 'center' });
    notice.y = top;
    panel.addChild(notice);
    nameWidget('highscores:notice', notice, () => notice.text);
    top += notice.height + 6;
  }
  const body = new Sprite();
  body.y = top;
  panel.addChild(body);
  const bodyHeight = BOX.height - top - 18;

  let entry: TextEntry | null = null;
  let closed = false;
  const onKey = (e: KeyboardEvent) => {
    if (e.repeat || (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Escape')) return;
    e.preventDefault();
    e.stopPropagation();
    close();
  };
  const close = () => {
    if (closed) return;
    closed = true;
    entry?.destroy();
    window.removeEventListener('keydown', onKey, true);
    layer.parent?.removeChild(layer);
    if (open === handle) open = null;
    options.onClose();
  };
  const handle = { close };
  open = handle;
  root.addChild(layer);
  nameWidget('highscores', panel, () => textsIn(panel));

  const showTable = (list: HighscoreEntry[], mine: number) => {
    entry?.destroy();
    entry = null;
    while (body.numChildren > 0) body.removeChildAt(0);
    const cols = [
      { x: 0, w: 36, align: 'right' as const },
      { x: 36, w: inner - 36 - 90 - 112, align: 'left' as const },
      { x: inner - 90 - 112, w: 90, align: 'right' as const },
      { x: inner - 112, w: 112, align: 'right' as const },
    ];
    const rowHeight = 25;
    let y = 0;
    const cell = (s: string, col: number, size: number, color: number) => {
      const c = cols[col];
      const t = text(s, { size, color, width: c.w - 10, align: c.align });
      fit(t, c.w - 14);
      t.x = PAD + c.x + 5;
      t.y = y + Math.round((rowHeight - t.height) / 2) + 2;
      body.addChild(t);
    };
    if (list.length === 0) {
      const none = text('NO SCORES YET', { size: 18, color: 0xcfcfcf, width: BOX.width, align: 'center' });
      none.y = Math.round((bodyHeight - 60) / 2);
      body.addChild(none);
    } else {
      ['#', 'NAME', 'HEIGHT', 'DATE'].forEach((h, i) => cell(h, i, 14, YELLOW));
      y += rowHeight;
      const row = (e: HighscoreEntry, i: number) => {
        if (i === mine) {
          body.addChild(
            shape((g) => {
              g.beginFill(ROW_HIGHLIGHT, 0.55);
              g.drawRect(PAD, y, inner, rowHeight);
              g.endFill();
            }),
          );
        }
        cell(String(i + 1), 0, 16, WHITE);
        cell(e.name || '—', 1, 16, e.name ? WHITE : 0x8a8a8a);
        cell(formatScore(e.score), 2, 16, WHITE);
        cell(formatDate(e.date), 3, 13, 0xcfcfcf);
        y += rowHeight;
      };
      list.slice(0, SHOWN).forEach((e, i) => row(e, i));
      if (mine >= SHOWN) {
        cell('...', 0, 16, 0x8a8a8a);
        y += rowHeight;
        row(list[mine], mine);
      }
    }
    const closeButton = actionButton('CLOSE', 150, 42, 22, close);
    closeButton.x = Math.round((BOX.width - 150) / 2);
    closeButton.y = bodyHeight - 42;
    body.addChild(closeButton);
    nameWidget('highscores:close', closeButton, () => 'CLOSE');
    window.addEventListener('keydown', onKey, true);
  };

  if (score === null) {
    showTable(loadHighscores(), -1);
    return;
  }

  const save = () => {
    const { list, index } = addHighscore(score, entry?.value ?? '');
    showTable(list, index);
  };
  const lines = [
    text('YOU REACHED', { size: 18, color: 0xcfcfcf, width: BOX.width, align: 'center' }),
    text(formatScore(score), { size: 46, color: WHITE, width: BOX.width, align: 'center', outline: true }),
    text('YOUR NAME (OPTIONAL)', { size: 18, color: YELLOW, width: BOX.width, align: 'center' }),
  ];
  entry = new TextEntry({
    width: 300,
    height: 42,
    size: 22,
    maxLength: MAX_NAME_LENGTH,
    value: lastName(),
    onEnter: save,
  });
  const saveButton = actionButton('SAVE', 150, 42, 22, save);
  const gaps = [4, 14, 8, 18];
  const items = [...lines, entry, saveButton];
  const total = items.reduce((h, o, i) => h + o.height + (gaps[i] ?? 0), 0);
  let y = Math.round((bodyHeight - total) / 2);
  items.forEach((o, i) => {
    o.x =
      o === entry
        ? Math.round((BOX.width - 300) / 2)
        : o === saveButton
          ? Math.round((BOX.width - 150) / 2)
          : 0;
    o.y = y;
    body.addChild(o);
    y += o.height + (gaps[i] ?? 0);
  });
  const e = entry;
  nameWidget('highscores:name', e, () => e.value);
  nameWidget('highscores:save', saveButton, () => 'SAVE');
  e.focus(true);
}

/** Closes the box if one is open (its onClose runs). */
export function closeHighscoreBox(): void {
  open?.close();
}
