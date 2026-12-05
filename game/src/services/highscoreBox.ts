// The high-score box over the stage: the local stand-in for the portal's box (docs/deviations.md DV6). In the
// original the portal loads its own box from the web over the game's `Highscores` screen, which shows the
// "PREPARING" graphic underneath; when the box closes, the services dispatch HighscoreEvent.CLOSE and the game
// goes back to the main menu.
//
// It is page HTML laid over the canvas, laid out in stage pixels (600 x 600) and scaled with the canvas. It uses the
// HUD's font (QTypeSquare, embedded in the main SWF). Two views:
// - save: the score just reached and a name field (optional, the last name typed already in it); Save or Enter
//   adds the score, with or without a name, and shows the table;
// - table: the top ten with name, height and date, the new score highlighted (and shown under the ten when it is
//   below them); Close goes back.
// Keys typed in the box stay out of the game, like the volume slider's.
import {
  MAX_NAME_LENGTH,
  SHOWN,
  addHighscore,
  lastName,
  loadHighscores,
  type HighscoreEntry,
} from './highscores';

const STAGE = 600;
const FONT = '"swf-roborampage_original-298", Impact, sans-serif';
const YELLOW = '#ffcc33';
const ROW_HIGHLIGHT = 'rgba(90, 160, 44, 0.55)';

let open: { close: () => void } | null = null;

export interface HighscoreBoxOptions {
  /** Called once when the box closes. */
  onClose: () => void;
  /** Where the box goes; the page's canvas is found by id `stage` when left out. */
  canvas?: HTMLElement | null;
  /** A line under the title (DV8: why a game saved no score). */
  notice?: string;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  style: Partial<CSSStyleDeclaration> = {},
  text = '',
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  Object.assign(e.style, style);
  if (text) e.textContent = text;
  return e;
}

function button(label: string): HTMLButtonElement {
  const b = el(
    'button',
    {
      font: `22px ${FONT}`,
      color: '#fff',
      padding: '6px 28px 4px',
      border: '2px solid #1d4a08',
      borderRadius: '6px',
      background: 'linear-gradient(#6cbf34, #2f6b12)',
      boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.35)',
      cursor: 'pointer',
      textShadow: '0 2px 0 rgba(0, 0, 0, 0.5)',
    },
    label,
  );
  b.type = 'button';
  return b;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatScore(score: number): string {
  return `${Math.round(score)} ft`;
}

/** Shows the table, or first the name field when `score` is given. Replaces a box that is already open. */
export function showHighscoreBox(score: number | null, options: HighscoreBoxOptions): void {
  open?.close();
  const canvas = options.canvas ?? document.getElementById('stage');

  const layer = el('div', {
    position: 'fixed',
    width: `${STAGE}px`,
    height: `${STAGE}px`,
    transformOrigin: '0 0',
    zIndex: '5',
  });
  layer.id = 'highscore-box';
  const place = () => {
    const r = canvas?.getBoundingClientRect();
    const w = r && r.width > 0 ? r.width : STAGE;
    layer.style.left = `${r?.left ?? 0}px`;
    layer.style.top = `${r?.top ?? 0}px`;
    layer.style.transform = `scale(${w / STAGE})`;
  };
  place();

  const panel = el('div', {
    position: 'absolute',
    left: '60px',
    top: '50px',
    width: '480px',
    height: '500px',
    boxSizing: 'border-box',
    padding: '18px 24px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
    background: 'linear-gradient(#282622, #12110f)',
    border: '3px solid #b88a2a',
    borderRadius: '10px',
    boxShadow: '0 6px 24px rgba(0, 0, 0, 0.7)',
    font: `18px ${FONT}`,
    color: '#fff',
    userSelect: 'none',
  });
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'High scores');
  const title = el(
    'div',
    { font: `40px ${FONT}`, color: YELLOW, textShadow: '0 3px 0 #000', letterSpacing: '1px' },
    'HIGH SCORES',
  );
  const body = el('div', {
    flex: '1',
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
  });
  panel.append(title);
  if (options.notice) {
    const notice = el('div', { font: `18px ${FONT}`, color: '#ff8a5a', textAlign: 'center' }, options.notice);
    notice.dataset.notice = 'true';
    panel.append(notice);
  }
  panel.append(body);
  layer.append(panel);

  // Keys and clicks in the box are the box's: the game listens on the window.
  const keep = (e: Event) => e.stopPropagation();
  for (const type of ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'wheel']) {
    layer.addEventListener(type, keep);
  }

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('resize', place);
    layer.remove();
    if (open === handle) open = null;
    options.onClose();
  };
  const handle = { close };
  open = handle;
  window.addEventListener('resize', place);
  document.body.appendChild(layer);

  const showTable = (list: HighscoreEntry[], mine: number) => {
    body.replaceChildren();
    const table = el('table', {
      width: '100%',
      tableLayout: 'fixed',
      borderCollapse: 'collapse',
      font: `16px ${FONT}`,
    });
    const cell = (tag: 'th' | 'td', text: string, align: string, style: Partial<CSSStyleDeclaration> = {}) =>
      el(
        tag,
        {
          textAlign: align,
          padding: '3px 5px 1px',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          fontWeight: 'normal',
          ...style,
        },
        text,
      );
    const columns = el('colgroup');
    for (const width of ['36px', '', '90px', '112px']) columns.append(el('col', width ? { width } : {}));
    const head = el('tr', { color: YELLOW, fontSize: '14px' });
    head.append(cell('th', '#', 'right'), cell('th', 'NAME', 'left'), cell('th', 'HEIGHT', 'right'));
    head.append(cell('th', 'DATE', 'right'));
    table.append(columns, head);
    const row = (e: HighscoreEntry, i: number) => {
      const tr = el('tr', { background: i === mine ? ROW_HIGHLIGHT : 'transparent' });
      tr.append(
        cell('td', String(i + 1), 'right'),
        cell('td', e.name || '—', 'left', { color: e.name ? '#fff' : '#8a8a8a' }),
        cell('td', formatScore(e.score), 'right'),
        cell('td', formatDate(e.date), 'right', { fontSize: '13px', color: '#cfcfcf' }),
      );
      return tr;
    };
    list.slice(0, SHOWN).forEach((e, i) => table.append(row(e, i)));
    if (mine >= SHOWN) {
      const gap = el('tr', { color: '#8a8a8a' });
      gap.append(cell('td', '…', 'right'));
      table.append(gap, row(list[mine], mine));
    }
    if (list.length === 0) {
      body.append(
        el('div', { flex: '1', display: 'flex', alignItems: 'center', color: '#cfcfcf' }, 'NO SCORES YET'),
      );
    } else {
      body.append(table, el('div', { flex: '1' }));
    }
    const closeButton = button('CLOSE');
    closeButton.addEventListener('click', close);
    body.append(closeButton);
    closeButton.focus({ preventScroll: true });
  };

  if (score === null) {
    showTable(loadHighscores(), -1);
    return;
  }

  const form = el('form', {
    flex: '1',
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '14px',
  });
  const label = el('label', { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' });
  const input = el('input', {
    width: '300px',
    font: `22px ${FONT}`,
    color: '#fff',
    background: '#0c0c0b',
    border: '2px solid #b88a2a',
    borderRadius: '4px',
    padding: '6px 10px 4px',
    textAlign: 'center',
    outline: 'none',
    userSelect: 'text',
  });
  input.type = 'text';
  input.maxLength = MAX_NAME_LENGTH;
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.value = lastName();
  label.append(el('span', { color: YELLOW }, 'YOUR NAME (OPTIONAL)'), input);
  const save = button('SAVE');
  save.type = 'submit';
  form.append(
    el('div', { color: '#cfcfcf' }, 'YOU REACHED'),
    el('div', { font: `46px ${FONT}`, color: '#fff', textShadow: '0 3px 0 #000' }, formatScore(score)),
    label,
    save,
  );
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const { list, index } = addHighscore(score, input.value);
    showTable(list, index);
  });
  body.append(form);
  input.focus({ preventScroll: true });
  input.select();
}

/** Closes the box if one is open (its onClose runs). */
export function closeHighscoreBox(): void {
  open?.close();
}
