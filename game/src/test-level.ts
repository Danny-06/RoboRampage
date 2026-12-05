// The test level (docs/test-level.md): the game as on the game page, with a debug panel beside it. Built with the
// game (vite.config.ts); the game page's menu links to it (DEBUG LEVEL), and its own menu links back (NORMAL GAME).
// Games played here save no scores.
import { startGame } from './boot';
import { attachExtras } from './extras/extras';
import { TestPanel } from './testlevel/panel';

const canvas = document.getElementById('stage');
const panel = document.getElementById('panel');
const controls = document.getElementById('controls');
if (!(canvas instanceof HTMLCanvasElement) || !panel || !controls) {
  throw new Error(
    'test-level.html must contain <canvas id="stage">, <div id="controls"> and <div id="panel">',
  );
}

void startGame(canvas, { overlay: true, controls, requireFocus: true }).then(({ player, main }) => {
  new TestPanel(panel, player, main, canvas);
  attachExtras(player, main, canvas, { page: 'test' });
  document.body.dataset.ready = 'true';
});
