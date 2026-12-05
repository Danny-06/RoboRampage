// The test level's enemy labels (docs/test-level.md): over each enemy robot, a health bar with its health and
// level. Drawn on a canvas over the stage, moved and scaled like the renderer (camera and shake), as the physics
// view is; the game draws nothing for it.
//
// - Health is the actor's own `health`, out of the starting health the robot factory gives each kind
//   (GlobalSettings: InsaneSaw 50, CrazyGun 100, Blimp 100, drone 50, junk 25, boss 1500).
// - Level is the robot's aggressiveness (its config, from the wave or the panel's spawn level). The boss's is its
//   strength, 1 to 5. A drone and junk have none.
import { Point } from '../flash/geom/Point';
import { Blimp } from '../game/com/miniclip/scrapattack/actors/blimps/Blimp';
import { BossActor } from '../game/com/miniclip/scrapattack/actors/bosses/BossActor';
import { CrazyGun } from '../game/com/miniclip/scrapattack/actors/crazygun/CrazyGun';
import { DroneBopperActor } from '../game/com/miniclip/scrapattack/actors/dronebopper/DroneBopperActor';
import { InsaneSaw } from '../game/com/miniclip/scrapattack/actors/insanesaw/InsaneSaw';
import { JunkRobot } from '../game/com/miniclip/scrapattack/actors/junk/JunkRobot';
import { GlobalSettings } from '../game/com/miniclip/scrapattack/GlobalSettings';
import { STAGE_HEIGHT, STAGE_WIDTH } from '../stage';
import { actorBounds, type GameWrapperInternals } from '../extras/game';

/** Renderer pixels per metre (GameWrapper's draw scale; the physics view uses the same). */
const SCALE = 30;
const BAR_WIDTH = 44;
const BAR_HEIGHT = 5;
/** The lowest the top row of the HUD reaches, in stage pixels. */
const TOP_CLEAR = 72;

interface Label {
  health: number;
  max: number;
  /** "lv 3", "str 4", or empty. */
  level: string;
}

/** What the label of an actor says, or null when the actor is not an enemy robot. */
function labelFor(a: object): Label | null {
  const health = (a as { health: number }).health;
  const label = (max: number, level: string): Label => ({
    health,
    max: Math.max(max, health),
    level,
  });
  if (a instanceof BossActor)
    return label(GlobalSettings.bossDefaultHealth, `str ${a.bossConfig.aggressiveness}`);
  if (a instanceof InsaneSaw)
    return label(GlobalSettings.insaneSawDefaultHealth, `lv ${a.sawConfig.aggressiveness}`);
  if (a instanceof CrazyGun)
    return label(GlobalSettings.crazyGunDefaultHealth, `lv ${a.crazyGunConfig.aggressiveness}`);
  if (a instanceof Blimp)
    return label(GlobalSettings.blimpDefaultHealth, `lv ${a.blimpConfig.aggressiveness}`);
  if (a instanceof DroneBopperActor) return label(GlobalSettings.droneDefaultHealth, '');
  if (a instanceof JunkRobot) return label(GlobalSettings.junkDefaultHealth, '');
  return null;
}

export class EnemyLabels {
  enabled = false;

  private readonly canvas: HTMLCanvasElement;

  private readonly ctx: CanvasRenderingContext2D;

  constructor(private readonly over: HTMLCanvasElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = STAGE_WIDTH;
    this.canvas.height = STAGE_HEIGHT;
    this.canvas.dataset.layer = 'enemy-labels';
    Object.assign(this.canvas.style, { position: 'absolute', pointerEvents: 'none', display: 'none' });
    over.insertAdjacentElement('afterend', this.canvas);
    this.ctx = this.canvas.getContext('2d')!;
  }

  /** Called after every rendered frame. Returns how many labels it drew (for the smoke test). */
  update(game: GameWrapperInternals | null): number {
    const renderer = game?._renderer;
    const world = game?._world;
    const show = this.enabled && renderer != null && world != null;
    this.canvas.style.display = show ? 'block' : 'none';
    if (!show) return 0;
    const o = this.over;
    this.canvas.style.left = `${o.offsetLeft}px`;
    this.canvas.style.top = `${o.offsetTop}px`;
    this.canvas.style.width = `${o.offsetWidth}px`;
    this.canvas.style.height = `${o.offsetHeight}px`;
    // Metres to stage pixels, through the renderer (camera and shake).
    const origin = renderer.localToGlobal(new Point(0, 0));
    const unit = renderer.localToGlobal(new Point(SCALE, SCALE));
    const sx = unit.x - origin.x;
    const sy = unit.y - origin.y;
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
    ctx.font = 'bold 10px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.lineJoin = 'round';
    let drawn = 0;
    for (const actor of world.actors ?? []) {
      const label = labelFor(actor);
      if (!label || label.health <= 0) continue;
      const box = actorBounds(actor);
      if (!box) continue;
      const centre = origin.x + ((box.left + box.right) / 2) * sx;
      const top = origin.y + box.top * sy;
      const bottom = origin.y + box.bottom * sy;
      // Enemies off the stage get no label; one partly off (the boss is taller than the stage, a robot coming in
      // at a side) keeps its label inside the stage.
      if (centre < -10 || centre > STAGE_WIDTH + 10 || bottom < 0 || top > STAGE_HEIGHT) continue;
      const text = `${label.level ? `${label.level} · ` : ''}${Math.ceil(label.health)}/${label.max}`;
      const half = Math.max(BAR_WIDTH, ctx.measureText(text).width) / 2 + 3;
      const x = Math.round(Math.max(half, Math.min(STAGE_WIDTH - half, centre)));
      // Below the HUD's top row (energy, height, weapon and the badge) when clamped.
      const y = Math.round(Math.max(TOP_CLEAR, Math.min(STAGE_HEIGHT - 10, top - 6)));
      const share = Math.max(0, Math.min(1, label.health / label.max));
      // The bar: dark frame, then green, amber or red for what is left.
      const left = x - BAR_WIDTH / 2;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
      ctx.fillRect(left - 1, y - 1, BAR_WIDTH + 2, BAR_HEIGHT + 2);
      ctx.fillStyle = share > 0.5 ? '#4fd67a' : share > 0.25 ? '#ffb02e' : '#ff5f5f';
      ctx.fillRect(left, y, Math.max(1, Math.round(BAR_WIDTH * share)), BAR_HEIGHT);
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.strokeText(text, x, y - 2);
      ctx.fillStyle = '#fff';
      ctx.fillText(text, x, y - 2);
      drawn++;
    }
    this.canvas.dataset.labels = String(drawn);
    return drawn;
  }
}
