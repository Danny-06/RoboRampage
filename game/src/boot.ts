// Starting the game on a canvas: shared by the game page (main.ts) and the test level (test-level.ts).
//
// Flash loads the main SWF, then constructs its document class (Main) and puts it on the stage. Here the main SWF's
// library (its asset classes and the HUD font) is loaded first, then Main is added; Main loads the rest (waves.json
// and the asset SWFs, through WaveLoader) as the original does.
import { Main } from './game/Main';
import { loadSwf } from './runtime/assets';
import { Player } from './runtime/player';
import { fontsReady } from './runtime/text/fonts';
import { attachOverlay } from './runtime/overlay';
import { attachVolumeControl } from './runtime/volume';
import { STAGE_HEIGHT, STAGE_WIDTH } from './stage';

const MAIN_SWF = 'roborampage_original.swf';

export interface StartedGame {
  player: Player;
  main: Main;
}

export interface StartOptions {
  /** Show the development overlay (frame rate, ticks, errors). */
  overlay: boolean;
  /** Where the overlay and the volume control go: the page itself unless given (the test level's side bar). */
  controls?: HTMLElement;
  /** The game takes input only while the stage has the focus (the test level, beside its panel). */
  requireFocus?: boolean;
}

export async function startGame(canvas: HTMLCanvasElement, options: StartOptions): Promise<StartedGame> {
  // The drawing surface always has the original stage size; only its size on screen changes.
  canvas.width = STAGE_WIDTH;
  canvas.height = STAGE_HEIGHT;
  const player = await Player.create({
    canvas,
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
    background: 0x000000,
    requireFocus: options.requireFocus,
  });
  if (options.overlay) attachOverlay(player, options.controls);
  attachVolumeControl(options.controls);
  await loadSwf(MAIN_SWF);
  await fontsReady();
  const main = new Main();
  player.stage.addChild(main);
  // Development only: lets a test drive ticks by hand when the page runs in the background (no animation frames).
  if (import.meta.env.DEV) (window as unknown as { __player?: Player }).__player = player;
  player.start();
  return { player, main };
}
