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
})
  .then(({ player, main }) => {
    // The menu's DEBUG LEVEL and SETTINGS buttons, cheat mode (docs/deviations.md DV7, DV8).
    attachExtras(player, main, canvas, { page: 'game' });
    document.body.dataset.ready = 'true';
    hideLoader();
  })
  .catch((e: unknown) => {
    showLoadError(e);
    throw e;
  });

/** The page's loading indicator (index.html): fades out once the game is ready. */
function hideLoader(): void {
  const loader = document.getElementById('loader');
  if (!loader) return;
  loader.classList.add('done');
  setTimeout(() => loader.remove(), 400);
}

/** Loading failed (a lost connection, a missing file): says so instead of loading for ever. */
function showLoadError(e: unknown): void {
  const loader = document.getElementById('loader');
  const text = loader?.querySelector('.text');
  if (!loader || !text) return;
  loader.classList.add('failed');
  const why = e instanceof Error ? e.message : String(e);
  text.textContent = `The game could not be loaded (${why}). Check the connection and reload the page.`;
}
