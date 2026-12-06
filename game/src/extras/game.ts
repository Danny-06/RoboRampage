// A handle on the running game for the page's own additions: the test level's panel (docs/test-level.md) and the
// menu buttons, settings and cheats (docs/deviations.md DV7, DV8). It reaches into private members of the ported
// classes, so it names here, and only here, the members it uses. The game's own code is not changed for it: the
// additions act through the paths the game itself uses (WaveManager.spawnWaveItem for enemies and bonuses,
// RoboMe.upgradeWeapon, World.giveAward, GameWrapper.pause), plus switches that replace a method on one object
// (god mode, waves off).
import type { DisplayObject } from '../flash/display/DisplayObject';
import { Point } from '../flash/geom/Point';
import { RoboMe } from '../game/com/miniclip/scrapattack/actors/robome/RoboMe';
import { InsaneSaw } from '../game/com/miniclip/scrapattack/actors/insanesaw/InsaneSaw';
import { CrazyGun } from '../game/com/miniclip/scrapattack/actors/crazygun/CrazyGun';
import { Blimp } from '../game/com/miniclip/scrapattack/actors/blimps/Blimp';
import { DroneBopperActor } from '../game/com/miniclip/scrapattack/actors/dronebopper/DroneBopperActor';
import { JunkRobot } from '../game/com/miniclip/scrapattack/actors/junk/JunkRobot';
import { BossActor } from '../game/com/miniclip/scrapattack/actors/bosses/BossActor';
import { BonusActor } from '../game/com/miniclip/scrapattack/actors/BonusActor';
import { Explosion } from '../game/com/miniclip/scrapattack/actors/Explosion';
import { Debris } from '../game/com/miniclip/scrapattack/actors/Debris';
import { CageActor } from '../game/com/miniclip/scrapattack/actors/CageActor';
import { TerrainActor } from '../game/com/miniclip/terraingame/actors/TerrainActor';
import { RoboMeDefeated } from '../game/com/miniclip/scrapattack/actors/robomedefeated/RoboMeDefeated';
import { TazerRay } from '../game/com/miniclip/scrapattack/gadgets/TazerRay';
import { BazookaAimCursor } from '../game/com/miniclip/scrapattack/gadgets/BazookaAimCursor';
import { Bullet } from '../game/com/miniclip/scrapattack/gadgets/Bullet';
import { FlamethrowerBullet } from '../game/com/miniclip/scrapattack/gadgets/FlamethrowerBullet';
import { Granade } from '../game/com/miniclip/scrapattack/gadgets/Granade';
import { Rocket } from '../game/com/miniclip/scrapattack/gadgets/Rocket';
import { Projectile } from '../game/com/miniclip/box2dgame/actors/Projectile';
import type { DisplayObjectContainer } from '../flash/display/DisplayObjectContainer';
import type Box2D from '../vendor/box2dweb/box2d.js';
import type { World } from '../game/com/miniclip/box2dgame/World';
import type { WaveItem } from '../game/com/miniclip/gameutils/waves/WaveItem';
import { GameWrapper } from '../game/com/miniclip/scrapattack/GameWrapper';
import { Event } from '../flash/events/Event';
import { MouseEvent } from '../flash/events/MouseEvent';
import { SimpleButton } from '../flash/display/SimpleButton';
import { InputManager } from '../game/InputManager';
import type { ScreenContainer } from '../game/com/miniclip/gameutils/gamemenus/ScreenContainer';
import { ScrapAttackMainMenu } from '../game/com/miniclip/scrapattack/screens/ScrapAttackMainMenu';
import { TopLayerClass } from '../game/com/miniclip/scrapattack/screens/TopLayerClass';
import type { AwardsManager } from '../game/com/miniclip/scrapattack/awards/AwardsManager';
import type { UpgradeableGun } from '../game/com/miniclip/scrapattack/gadgets/UpgradeableGun';
import type { HUD } from '../game/com/miniclip/scrapattack/hud/HUD';
import type { ScrapAttackRenderer } from '../game/com/miniclip/scrapattack/rendering/ScrapAttackRenderer';
import type { ScrapAttackAudio } from '../game/com/miniclip/scrapattack/sound/ScrapAttackAudio';

export interface WaveManagerInternals {
  spawnWaveItem(item: WaveItem): void;
  nextWave(): void;
  update(): void;
  pause(): void;
  resume(): void;
  _enemyCount: number;
  _maxEnemyCount: number;
}

export interface GameWrapperInternals {
  _world: World | null;
  _renderer: ScrapAttackRenderer | null;
  _newHUD: HUD | null;
  _robome: RoboMe | null;
  _waveManager: WaveManagerInternals | null;
  _awardsManager: AwardsManager | null;
  _soundManager: ScrapAttackAudio | null;
  _running: boolean;
  _playerScore: number;
  waveCount: number;
  pause(): void;
  resume(): void;
}

export interface GunInternals {
  _upgradeLevel: number;
  _ammunitionByLevel: number[];
  _maxAmmunitionByLevel: number[];
}

function findOnStage<T>(
  o: DisplayObject | null,
  cls: abstract new (...args: never[]) => T,
  depth = 0,
): T | null {
  if (!o || depth > 12) return null;
  if (o instanceof cls) return o.stage ? o : null;
  const c = o as DisplayObjectContainer;
  const n = typeof c.numChildren === 'number' ? c.numChildren : 0;
  for (let i = 0; i < n; i++) {
    const r = findOnStage(c.getChildAt(i), cls, depth + 1);
    if (r) return r;
  }
  return null;
}

/** The game in progress under `root`, or null on the menus. */
export function findGame(root: DisplayObject): GameWrapperInternals | null {
  return findOnStage(root, GameWrapper) as GameWrapperInternals | null;
}

/** Whether the main menu shows: a game started before it does is lost when the menu comes up after loading. */
export function mainMenuShown(root: DisplayObject): boolean {
  return findOnStage(root, ScrapAttackMainMenu) != null;
}

/** The child named `name` anywhere under `o` (the first found, depth first). */
function findByName(o: DisplayObject | null, name: string, depth = 0): DisplayObject | null {
  if (!o || depth > 12) return null;
  const c = o as DisplayObjectContainer;
  const n = typeof c.numChildren === 'number' ? c.numChildren : 0;
  for (let i = 0; i < n; i++) {
    const child = c.getChildAt(i);
    if (child.name === name) return child;
    const r = findByName(child, name, depth + 1);
    if (r) return r;
  }
  return null;
}

/** A button of the main menu's art (MainMenuScreen), by instance name, while the menu shows. */
export function mainMenuButton(root: DisplayObject, name: string): DisplayObject | null {
  return findByName(findOnStage(root, ScrapAttackMainMenu), name);
}

/** ScrapAttackMainMenu's handlers for its two portal buttons (they open miniclip.com pages). */
interface MainMenuInternals {
  handleClickDownloads: (e: Event) => void;
  handleClickMoreGames: (e: Event) => void;
}

/**
 * One of the main menu's portal buttons, DOWNLOAD WALLPAPERS or PLAY MORE GAMES, with the menu's own click handler
 * taken off it, so the page can give it a label and a job of its own (DV7). Null when the menu is not up.
 */
export function takeOverMenuButton(
  root: DisplayObject,
  name: 'btnDownloadWallpapers' | 'btnPlayMoreGames',
): SimpleButton | null {
  const menu = findOnStage(root, ScrapAttackMainMenu);
  const b = findByName(menu, name);
  if (!menu || !(b instanceof SimpleButton)) return null;
  const m = menu as unknown as MainMenuInternals;
  b.removeEventListener(
    MouseEvent.CLICK,
    name === 'btnDownloadWallpapers' ? m.handleClickDownloads : m.handleClickMoreGames,
  );
  return b;
}

/** GameWrapper's private members that quitting uses (gamePaused, quitToMainMenu). */
interface QuitInternals {
  _running: boolean;
  _newHUD: { _pausedOverlay?: { visible: boolean } } | null;
  resume(): void;
  handleEnterFrame: (e: Event) => void;
  unHookStageEvents(): void;
  removeEventListener(type: string, listener: (e: Event) => void): void;
}

/** Whether the game in progress shows its PAUSED screen (HUD.paused shows the overlay). */
export function gamePaused(g: GameWrapperInternals): boolean {
  const w = g as unknown as QuitInternals;
  return !w._running && w._newHUD?._pausedOverlay?.visible === true;
}

/**
 * Leaves the game in progress for the main menu (docs/deviations.md DV10). The original has no way out but game
 * over; this does what GameWrapper.finishGame does to stop a game, without saving a score or dispatching COMPLETE
 * (which would open the high-score box), then shows the menu. ScrapAttackGameScreen.hide, which the screen switch
 * calls, destroys the game as it does after game over.
 * - A paused game is resumed first: resume() turns the game's sounds back on (pause() paused them, and the menu's
 *   music would stay silent) and removes the PAUSED screen's click handler from the stage.
 * - GameWrapper.destroy leaves the stage's ACTIVATE and DEACTIVATE handlers in place, which would call resume() on
 *   the destroyed game; unHookStageEvents removes them, as finishGame does.
 * - The game screen's Statistics samples the weapon in hand every second until its finish(), which the screen calls
 *   at game over; without it the sampling reads the destroyed RoboMe. It is called here the same way. No play is
 *   counted and no score is saved: those follow game over only.
 */
export function quitToMainMenu(main: DisplayObject, g: GameWrapperInternals): void {
  const w = g as unknown as QuitInternals;
  if (!w._running) w.resume();
  w._running = false;
  w.removeEventListener(Event.ENTER_FRAME, w.handleEnterFrame);
  InputManager.disable();
  w.unHookStageEvents();
  // The game's screen (ScrapAttackGameScreen) holds the session's Statistics.
  const screen = (g as unknown as DisplayObject).parent as { _stats?: { finish(): void } | null } | null;
  screen?._stats?.finish();
  (main as unknown as ScreenContainer).showScreen('MainMenu');
}

/** The MINICLIP logo of the top layer (TopLayerClass `miniclip`), over the menus and the game. */
export function miniclipLogo(root: DisplayObject): DisplayObject | null {
  return findByName(findOnStage(root, TopLayerClass), 'miniclip');
}

export function gunInternals(gun: UpgradeableGun): GunInternals {
  return gun as unknown as GunInternals;
}

/**
 * Debris touching RoboMe; with `above`, only pieces whose middle is higher than his. The terrain does not merge
 * debris over RoboMe (TerrainActor.protectActor), so pieces that land on him stay there as loose bodies.
 */
export function debrisTouching(robo: RoboMe, above: boolean): Set<Debris> {
  const found = new Set<Debris>();
  const { _bodies: bodies } = robo as unknown as { _bodies: Box2D.Dynamics.b2Body[] };
  for (const body of bodies) {
    for (let e = body.GetContactList(); e; e = e.next) {
      const other: unknown = e.other.GetUserData();
      if (!e.contact.IsTouching() || !(other instanceof Debris)) continue;
      // Box2D's y grows downwards here: higher is less.
      if (!above || other.position.y < robo.position.y) found.add(other);
    }
  }
  return found;
}

/** The box around all of an actor's fixtures, in metres (Box2D's y grows downwards), or null without any. */
export function actorBounds(
  actor: object,
): { left: number; top: number; right: number; bottom: number } | null {
  const { _bodies: bodies } = actor as { _bodies?: Box2D.Dynamics.b2Body[] };
  let box: { left: number; top: number; right: number; bottom: number } | null = null;
  for (const body of bodies ?? []) {
    for (let f = body.GetFixtureList(); f; f = f.GetNext()) {
      const { lowerBound: lo, upperBound: hi } = f.GetAABB();
      if (!box) box = { left: lo.x, top: lo.y, right: hi.x, bottom: hi.y };
      else {
        box.left = Math.min(box.left, lo.x);
        box.top = Math.min(box.top, lo.y);
        box.right = Math.max(box.right, hi.x);
        box.bottom = Math.max(box.bottom, hi.y);
      }
    }
  }
  return box;
}

/** How far either side of RoboMe a pit's rim is looked for, in metres. */
const PIT_REACH = 3;

/** How much higher than the ground under RoboMe both rims must be for him to count as stuck, in metres. */
const PIT_DEPTH = 2;

/**
 * The pit RoboMe stands in, if any: the terrain does not merge debris over him, so debris merging close by on both
 * sides can build steep walls around the spot he stands on, too narrow and too high to jump out of. Gives the
 * surface node range from rim to rim and the height (a surface y: y grows downwards) of the lower rim.
 */
export function pitAround(robo: RoboMe): { from: number; to: number; rimY: number } | null {
  const terrain = robo.terrain;
  if (!terrain) return null;
  const surface = terrain.surface;
  const nodes = surface.surfaceNodes;
  const at = Math.round((robo.position.x - terrain.position.x - terrain.offsetH) / surface.gridH);
  if (at < 0 || at >= nodes.length) return null;
  const reach = Math.round(PIT_REACH / surface.gridH);
  // Up each slope as long as it keeps rising (y falling), to the highest node within reach.
  const rim = (step: number) => {
    let best = at;
    for (let i = at + step; i >= 0 && i < nodes.length && Math.abs(i - at) <= reach; i += step) {
      if (nodes[i] > nodes[i - step]) break;
      if (nodes[i] < nodes[best]) best = i;
    }
    return best;
  };
  const left = rim(-1);
  const right = rim(1);
  const floor = nodes[at];
  if (floor - nodes[left] < PIT_DEPTH || floor - nodes[right] < PIT_DEPTH) return null;
  return { from: left, to: right, rimY: Math.max(nodes[left], nodes[right]) };
}

/**
 * Fills the pit RoboMe stands in up to its lower rim, rebuilds the terrain's shapes and lifts him onto it. A pile
 * can keep rising beyond PIT_REACH, so this goes on until he is in no pit (at most a few rounds).
 */
export function levelPit(robo: RoboMe): boolean {
  const terrain = robo.terrain;
  if (!terrain) return false;
  const surface = terrain.surface;
  const nodes = surface.surfaceNodes;
  const local = robo.position.x - terrain.position.x - terrain.offsetH;
  const above = terrain.position.y + surface.getElevationAt(local) - robo.position.y;
  let levelled = false;
  for (let round = 0; round < 10; round++) {
    const pit = pitAround(robo);
    if (!pit) break;
    for (let i = pit.from; i <= pit.to; i++) nodes[i] = Math.min(nodes[i], pit.rimY);
    levelled = true;
  }
  if (!levelled) return false;
  terrain.updateShapes();
  robo.setPosition(new Point(robo.position.x, terrain.position.y + surface.getElevationAt(local) - above));
  return true;
}

// The actor classes the census names. The build shortens class names, so they are written out here; a subclass
// comes before its base class (Bullet before Projectile).
const ACTOR_CLASSES: [string, abstract new (...args: never[]) => object][] = [
  ['RoboMe', RoboMe],
  ['InsaneSaw', InsaneSaw],
  ['CrazyGun', CrazyGun],
  ['Blimp', Blimp],
  ['DroneBopperActor', DroneBopperActor],
  ['JunkRobot', JunkRobot],
  ['BossActor', BossActor],
  ['BonusActor', BonusActor],
  ['Explosion', Explosion],
  ['Debris', Debris],
  ['CageActor', CageActor],
  ['TerrainActor', TerrainActor],
  ['RoboMeDefeated', RoboMeDefeated],
  ['TazerRay', TazerRay],
  ['BazookaAimCursor', BazookaAimCursor],
  ['Bullet', Bullet],
  ['FlamethrowerBullet', FlamethrowerBullet],
  ['Granade', Granade],
  ['Rocket', Rocket],
  ['Projectile', Projectile],
];

function actorName(a: object): string {
  for (const [name, cls] of ACTOR_CLASSES) if (a instanceof cls) return name;
  return a.constructor.name;
}

/** Actors of the world counted by class, most first. */
export function actorCensus(world: World): [string, number][] {
  const counts = new Map<string, number>();
  for (const a of world.actors ?? []) {
    const name = actorName(a);
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]);
}
