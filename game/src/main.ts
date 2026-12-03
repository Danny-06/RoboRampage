import './style.css';
import { Player } from './runtime/player';
import { attachOverlay } from './runtime/overlay';
import { STAGE_HEIGHT, STAGE_WIDTH, fitStage } from './stage';

const element = document.getElementById('stage');
if (!(element instanceof HTMLCanvasElement)) {
  throw new Error('index.html must contain <canvas id="stage">');
}
const canvas = element;

// The drawing surface always has the original stage size; only its size on screen changes.
canvas.width = STAGE_WIDTH;
canvas.height = STAGE_HEIGHT;

function layout(): void {
  const fit = fitStage(window.innerWidth, window.innerHeight);
  canvas.style.left = `${fit.left}px`;
  canvas.style.top = `${fit.top}px`;
  canvas.style.width = `${fit.width}px`;
  canvas.style.height = `${fit.height}px`;
}

window.addEventListener('resize', layout);
layout();

// The game itself is ported from Phase 5 on; until then the loop runs an empty stage.
async function start(): Promise<void> {
  const player = await Player.create({
    canvas,
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
    background: 0x000000,
  });
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('dev')) attachOverlay(player);
  player.start();
}
void start();
