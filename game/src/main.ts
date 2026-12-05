import './style.css';
import { startGame } from './boot';
import { attachExtras } from './extras/extras';
import { unlockAudio } from './runtime/audio/audio';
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
    showStartScreen();
  })
  .catch((e: unknown) => {
    showLoadError(e);
    throw e;
  });

/**
 * Turns the loading indicator into the start screen (index.html). Browsers let a page play sound only after a click
 * or key press, so the game's music would otherwise start at the first click on the menu, some time after the menu
 * shows. Here that first press is asked for: it starts the sound (unlockAudio, inside the gesture), then the start
 * screen fades out and the menu's music plays from its start, with the menu. A key press does the same and does not
 * reach the game. A browser that says sound is already allowed (getAutoplayPolicy, Firefox) skips the screen.
 */
function showStartScreen(): void {
  const loader = document.getElementById('loader');
  if (!loader) return;
  const policy = (navigator as { getAutoplayPolicy?: (type: string) => string }).getAutoplayPolicy?.(
    'audiocontext',
  );
  if (policy === 'allowed') {
    unlockAudio();
    hideLoader();
    return;
  }
  loader.classList.add('ready');
  const text = loader.querySelector('.text');
  if (text) text.textContent = 'Sound starts with your first click or key press';
  const start = loader.querySelector<HTMLButtonElement>('button.start');
  let started = false;
  let swallowKey: string | null = null;
  const go = (e: Event) => {
    if (started) return;
    started = true;
    e.preventDefault();
    e.stopPropagation();
    unlockAudio();
    loader.removeEventListener('pointerdown', go);
    window.removeEventListener('keydown', onKeyDown, true);
    hideLoader();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.repeat || e.key === 'Tab') return;
    // The key that starts the game does not reach it, neither down nor up.
    swallowKey = e.code;
    go(e);
  };
  const onKeyUp = (e: KeyboardEvent) => {
    if (swallowKey !== e.code) return;
    swallowKey = null;
    e.stopPropagation();
    window.removeEventListener('keyup', onKeyUp, true);
  };
  // Anywhere on the screen, not only the button; capture keeps the press from the game's own listeners.
  loader.addEventListener('pointerdown', go);
  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('keyup', onKeyUp, true);
  start?.focus({ preventScroll: true });
}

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
