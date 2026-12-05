// The game loop (PLAN.md 4.3, docs/deviations.md DV2): fixed ticks of 1/60 s, each the frame sequence of
// docs/architecture.md ("Flash's frame sequence"):
//
//   1. input events and events that browser callbacks queued (sounds ending, files loaded)
//   2. timers and timeouts that are due
//   3. every playing clip on the stage moves its playhead
//   4. enterFrame to every listener
//   5. the clips build their new frames
//   6. frame scripts (stop(), run while building)
//   7. render, once per animation frame after its ticks
//
// The browser's animation frames drive it. Time is added up and spent in whole ticks; after a long gap (a hidden
// tab, a breakpoint) at most MAX_CATCH_UP ticks run and the rest is dropped, so the game slows down instead of
// jumping. An error in a step is reported and the next step runs (trap 13).
import { autoDetectRenderer, type Renderer } from 'pixi.js';
import { advanceTree, constructTree, nextTickStamp } from '../flash/display/MovieClip';
import { Stage } from '../flash/display/Stage';
import { Event } from '../flash/events/Event';
import { broadcast } from '../flash/events/EventDispatcher';
import { clock, MS_PER_TICK } from './clock';
import { reportError, setErrorTick } from './errors';
import { attachInput, deliverInput } from './input';
import { deliverQueued } from './later';
import { registerEffects } from './render/effects';
import { prepareForRender } from './render/prepare';
import { setRenderer } from './render/renderer';

/** Ticks run at most per animation frame. */
export const MAX_CATCH_UP = 4;

export interface PlayerOptions {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  /** Background colour, RGB (the SWF's background). */
  background?: number;
  /** Input only while the canvas has the focus (runtime/input.ts; the test level). */
  requireFocus?: boolean;
}

export class Player {
  readonly stage: Stage;
  /** Animation frames rendered in the last second. */
  fps = 0;
  /** Called after each animation frame that rendered (the development overlay). */
  onRender: (() => void) | null = null;
  /**
   * Game time per real time; 1 everywhere but the test level's speed control. At most MAX_CATCH_UP ticks run per
   * animation frame, so above that many times 60 frames a second the game runs slower than asked.
   */
  timeScale = 1;
  private running = false;
  private rafId = 0;
  private last = -1;
  private owed = 0;
  private frames = 0;
  private fpsSince = 0;
  private detachInput: (() => void) | null = null;

  private constructor(
    readonly canvas: HTMLCanvasElement,
    readonly renderer: Renderer,
    width: number,
    height: number,
  ) {
    this.stage = new Stage(width, height);
  }

  static async create(o: PlayerOptions): Promise<Player> {
    registerEffects();
    const renderer = await autoDetectRenderer({
      preference: 'webgl',
      canvas: o.canvas,
      width: o.width,
      height: o.height,
      background: o.background ?? 0xffffff,
      antialias: false, // as the parity test renders; the art is rasterised already
      premultipliedAlpha: true,
      useBackBuffer: true, // the overlay and multiply blends read the back buffer
    });
    setRenderer(renderer);
    const p = new Player(o.canvas, renderer, o.width, o.height);
    p.detachInput = attachInput(o.canvas, () => ({ width: o.width, height: o.height }), {
      requireFocus: o.requireFocus,
    });
    return p;
  }

  /** One tick, steps 1 to 6. */
  tick(): void {
    runTick(this.stage);
  }

  /** Step 7. */
  render(): void {
    step('render', () => {
      prepareForRender();
      this.renderer.render(this.stage.view);
    });
    this.canvas.style.cursor = this.stage._cursor;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = -1;
    this.owed = 0;
    const frame = (now: number) => {
      if (!this.running) return;
      this.rafId = requestAnimationFrame(frame);
      if (this.last < 0) {
        this.last = now;
        this.fpsSince = now;
      }
      this.owed += (now - this.last) * this.timeScale;
      this.last = now;
      let ran = 0;
      while (this.owed >= MS_PER_TICK - 0.5 && ran < MAX_CATCH_UP) {
        this.tick();
        this.owed -= MS_PER_TICK;
        ran++;
      }
      if (ran === MAX_CATCH_UP) this.owed = 0;
      if (this.owed < 0) this.owed = 0;
      if (ran > 0) {
        this.render();
        this.frames++;
        this.onRender?.();
      }
      if (now - this.fpsSince >= 1000) {
        this.fps = Math.round((this.frames * 1000) / (now - this.fpsSince));
        this.frames = 0;
        this.fpsSince = now;
      }
    };
    this.rafId = requestAnimationFrame(frame);
  }

  /** Whether start() is in effect (the test level's freeze). */
  get isRunning(): boolean {
    return this.running;
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  destroy(): void {
    this.stop();
    this.detachInput?.();
    setRenderer(null);
    this.renderer.destroy();
  }
}

/** Steps 1 to 6 of one tick on a stage (Player.tick; unit tests call it without a renderer). */
export function runTick(stage: Stage): void {
  nextTickStamp();
  setErrorTick(clock.ticks + 1);
  step('input', () => {
    deliverInput(stage);
    deliverQueued();
  });
  step('timers', () => clock.advance());
  step('advance', () => advanceTree(stage));
  step('enterFrame', () => broadcast(Event.ENTER_FRAME));
  step('construct', () => constructTree(stage));
}

function step(where: string, fn: () => void): void {
  try {
    fn();
  } catch (e) {
    reportError(e, where);
  }
}
