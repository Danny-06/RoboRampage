import './style.css';
import { startGame } from './boot';
import { attachExtras } from './extras/extras';
import { fitStage } from './stage';

const element = document.getElementById('stage');
if (!(element instanceof HTMLCanvasElement)) {
  throw new Error('index.html must contain <canvas id="stage">');
}
const canvas = element;

function layout(): void {
  const fit = fitStage(window.innerWidth, window.innerHeight);
  canvas.style.left = `${fit.left}px`;
  canvas.style.top = `${fit.top}px`;
  canvas.style.width = `${fit.width}px`;
  canvas.style.height = `${fit.height}px`;
}

window.addEventListener('resize', layout);
layout();

void startGame(canvas, {
  overlay: import.meta.env.DEV || new URLSearchParams(location.search).has('dev'),
}).then(({ player, main }) => {
  // The menu's DEBUG LEVEL and SETTINGS buttons, cheat mode (docs/deviations.md DV7, DV8).
  attachExtras(player, main, canvas, { page: 'game' });
  document.body.dataset.ready = 'true';
});
