// The development overlay (PLAN.md Phase 4): frame rate, tick count, errors (trap 13: reported, not thrown) and
// Flash features the game used that the port does not have (stubs). A line of text over the top left of the
// page; it takes no clicks. The latest error is shown under it until the next one.
import { clock } from './clock';
import { errorText, reportedErrorCount, reportedErrors } from './errors';
import type { Player } from './player';
import { stubsSeen } from './stub';

const UPDATE_MS = 250;

export function attachOverlay(player: Player, parent: HTMLElement = document.body): () => void {
  const box = document.createElement('div');
  box.id = 'dev-overlay';
  Object.assign(box.style, {
    position: 'fixed',
    left: '4px',
    top: '4px',
    zIndex: '10',
    padding: '2px 6px',
    font: '12px/1.4 ui-monospace, Consolas, monospace',
    color: '#fff',
    background: 'rgba(0, 0, 0, 0.6)',
    pointerEvents: 'none',
    whiteSpace: 'pre',
    maxWidth: 'calc(100vw - 20px)',
    overflow: 'hidden',
  });
  const line = document.createElement('div');
  const error = document.createElement('div');
  error.style.color = '#ff8080';
  box.append(line, error);
  parent.appendChild(box);

  let last = 0;
  const update = () => {
    const now = performance.now();
    if (now - last < UPDATE_MS) return;
    last = now;
    const stubs = stubsSeen();
    line.textContent =
      `${player.fps} fps  tick ${clock.ticks}  errors ${reportedErrorCount()}` +
      (stubs.length ? `  stubs ${stubs.length}: ${stubs.join(', ')}` : '');
    const errs = reportedErrors();
    const e = errs[errs.length - 1];
    error.textContent = e ? `tick ${e.tick} [${e.where}] ${errorText(e.error)}` : '';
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
