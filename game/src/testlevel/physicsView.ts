// The original's physics view (GameWrapper.initDebugDraw, compiled in but switched off with `_renderPhysics`):
// the game drawn at half alpha and Box2D's shapes over it, at 30 pixels a metre in the renderer's coordinates, fill
// alpha 0.5, lines 1 pixel. The original drew into the renderer sprite; box2dweb's b2DebugDraw draws on a 2D
// canvas, so the shapes go on a canvas over the stage, moved and scaled like the renderer (camera and shake).
import { Point } from '../flash/geom/Point';
import Box2D from '../vendor/box2dweb/box2d.js';
import { STAGE_HEIGHT, STAGE_WIDTH } from '../stage';
import type { GameWrapperInternals } from '../extras/game';

const { b2DebugDraw } = Box2D.Dynamics;

export class PhysicsView {
  enabled = false;

  private readonly canvas: HTMLCanvasElement;

  private readonly ctx: CanvasRenderingContext2D;

  private readonly draw = new b2DebugDraw();

  private dimmed: GameWrapperInternals | null = null;

  constructor(private readonly over: HTMLCanvasElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = STAGE_WIDTH;
    this.canvas.height = STAGE_HEIGHT;
    Object.assign(this.canvas.style, { position: 'absolute', pointerEvents: 'none', display: 'none' });
    over.insertAdjacentElement('afterend', this.canvas);
    this.ctx = this.canvas.getContext('2d')!;
    this.draw.SetSprite(this.ctx);
    this.draw.SetDrawScale(30);
    this.draw.SetFillAlpha(0.5);
    this.draw.SetLineThickness(1);
    this.draw.SetFlags(b2DebugDraw.e_shapeBit);
  }

  /** Called after every rendered frame. */
  update(game: GameWrapperInternals | null): void {
    const renderer = game?._renderer;
    const world = game?._world?.world;
    const show = this.enabled && game != null && renderer != null && world != null;
    this.dim(show ? game : null);
    this.canvas.style.display = show ? 'block' : 'none';
    if (!show) return;
    const o = this.over;
    this.canvas.style.left = `${o.offsetLeft}px`;
    this.canvas.style.top = `${o.offsetTop}px`;
    this.canvas.style.width = `${o.offsetWidth}px`;
    this.canvas.style.height = `${o.offsetHeight}px`;
    const origin = renderer.localToGlobal(new Point(0, 0));
    const unit = renderer.localToGlobal(new Point(1, 1));
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
    ctx.setTransform(unit.x - origin.x, 0, 0, unit.y - origin.y, origin.x, origin.y);
    world.SetDebugDraw(this.draw);
    world.DrawDebugData();
  }

  /** The original sets the renderer's composition to half alpha while the shapes show. */
  private dim(game: GameWrapperInternals | null): void {
    if (this.dimmed === game) return;
    if (this.dimmed?._renderer) this.dimmed._renderer.compo.alpha = 1;
    this.dimmed = game;
    if (game?._renderer) game._renderer.compo.alpha = 0.5;
  }
}
