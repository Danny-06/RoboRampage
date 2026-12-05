import './style.css';
import { Main } from './game/Main';
import { loadSwf } from './runtime/assets';
import { Player } from './runtime/player';
import { fontsReady } from './runtime/text/fonts';
import { attachOverlay } from './runtime/overlay';
import { attachVolumeControl } from './runtime/volume';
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

// Flash loads the main SWF, then constructs its document class (Main) and puts it on the stage. Here the main SWF's
// library (its asset classes and the HUD font) is loaded first, then Main is added; Main loads the rest (waves.json
// and the asset SWFs, through WaveLoader) as the original does.
const MAIN_SWF = 'roborampage_original.swf';

async function start(): Promise<void> {
  const player = await Player.create({
    canvas,
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
    background: 0x000000,
  });
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('dev')) attachOverlay(player);
  attachVolumeControl();
  await loadSwf(MAIN_SWF);
  await fontsReady();
  player.stage.addChild(new Main());
  // Development only: lets a test drive ticks by hand when the page runs in the background (no animation frames).
  if (import.meta.env.DEV) (window as unknown as { __player?: Player }).__player = player;
  player.start();
}
void start();
