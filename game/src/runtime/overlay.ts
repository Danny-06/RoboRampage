// The development overlay (PLAN.md Phase 4): frame rate, errors (trap 13: reported, not thrown) and
// Flash features the game used that the port does not have (stubs). A chip over the top left of the page (chips.ts),
// with a dot that goes amber or red when frames are dropped; it takes no clicks. The latest error is shown under it
// until the next one.
import { errorText, reportedErrorCount, reportedErrors } from './errors';
import type { Player } from './player';
import { stubsSeen } from './stub';
import { ensureChipStyle } from './chips';

const UPDATE_MS = 250;

export function attachOverlay(player: Player, parent: HTMLElement = document.body): () => void {
  ensureChipStyle();
  const box = document.createElement('div');
  box.id = 'dev-overlay';
  box.className = 'rr-chip';
  const stats = document.createElement('div');
  stats.className = 'stats';
  const stat = (cls = 'stat') => {
    const s = document.createElement('span');
    s.className = cls;
    stats.append(s);
    return s;
  };
  const fps = stat();
  const errors = stat();
  const stubs = stat();
  const error = document.createElement('div');
  error.className = 'error';
  box.append(stats, error);
  parent.appendChild(box);

  /** Sets a stat to a bold value and a label, if they changed; `dot` puts a coloured dot first. */
  const show = (s: HTMLElement, value: string, label: string, cls = 'stat', dot = '') => {
    const key = `${cls}|${value}|${label}|${dot}`;
    if (s.dataset.key === key) return;
    s.dataset.key = key;
    s.className = cls;
    const b = document.createElement('b');
    b.textContent = value;
    const parts: (Node | string)[] = [b, ` ${label}`];
    if (dot) {
      const i = document.createElement('i');
      i.className = dot;
      parts.unshift(i);
    }
    s.replaceChildren(...parts);
  };
  let last = 0;
  const update = () => {
    const now = performance.now();
    if (now - last < UPDATE_MS) return;
    last = now;
    // Green at full speed, amber when frames are dropped, red at half speed or less.
    const dot = player.fps >= 55 ? 'dot' : player.fps >= 30 ? 'dot slow' : 'dot bad';
    show(fps, String(player.fps), 'fps', 'stat', dot);
    const count = reportedErrorCount();
    show(errors, String(count), count === 1 ? 'error' : 'errors', count > 0 ? 'stat bad' : 'stat');
    const seen = stubsSeen();
    if (seen.length) show(stubs, String(seen.length), `stubs: ${seen.join(', ')}`);
    stubs.hidden = seen.length === 0;
    const errs = reportedErrors();
    const e = errs[errs.length - 1];
    const text = e ? `tick ${e.tick} [${e.where}] ${errorText(e.error)}` : '';
    if (error.textContent !== text) error.textContent = text;
  };
  const before = player.onRender;
  player.onRender = () => {
    before?.();
    update();
  };
  update();
  return () => {
    player.onRender = before;
    box.remove();
  };
}
