// The test level's debug panel (docs/test-level.md): page HTML beside the stage. Controls act on the game in
// progress through game.ts; switches that must hold (god mode, endless ammunition, waves off) are applied again
// after every rendered frame, so the game's own resume or a new game cannot undo them.
import { isA } from '../flash/as3';
import type { Main } from '../game/Main';
import { Debris } from '../game/com/miniclip/scrapattack/actors/Debris';
import { ActorIDs } from '../game/com/miniclip/scrapattack/actors/ActorIDs';
import { EnemyRobot } from '../game/com/miniclip/scrapattack/actors/EnemyRobot';
import { AwardsManager } from '../game/com/miniclip/scrapattack/awards/AwardsManager';
import { SoundMessage } from '../game/com/miniclip/box2dgame/events/SoundMessage';
import { TextMessage } from '../game/com/miniclip/box2dgame/events/TextMessage';
import { GlobalSettings } from '../game/com/miniclip/scrapattack/GlobalSettings';
import { ScrapAttackAudio } from '../game/com/miniclip/scrapattack/sound/ScrapAttackAudio';
import { WaveItem } from '../game/com/miniclip/gameutils/waves/WaveItem';
import { clock, TICKS_PER_SECOND } from '../runtime/clock';
import { errorText, reportedErrorCount, reportedErrors } from '../runtime/errors';
import type { Player } from '../runtime/player';
import { stubsSeen } from '../runtime/stub';
import { showHighscoreBox } from '../services/highscoreBox';
import {
  actorCensus,
  debrisTouching,
  findGame,
  levelPit,
  mainMenuShown,
  pitAround,
  type GameWrapperInternals,
} from '../extras/game';
import { applyCheats } from '../extras/cheats';
import { EnemyLabels } from './enemyLabels';
import { PhysicsView } from './physicsView';

const WEAPONS = ['Minigun', 'Bazooka', 'Flamethrower', 'Tazer'];
const JUNK_TYPES = [
  'junkMonkey',
  'junkMonsterTruck',
  'junkAgeOfSpeed',
  'junkJetSki',
  'junkMotocross',
  'airShow',
];
const BOSS_WEAPONS: [string, number][] = [
  ['saw', 1],
  ['bazooka', 2],
  ['guns', 4],
  ['flame', 8],
  ['drops enemies', 16],
];
/**
 * The bosses the game sends (waves.json: `bossweapons` of its three boss waves, then WaveManager.createRandomWaveSet's
 * '11111'), with the strength they get: the first three come at difficulty 5, 9 and 14, strength 1 (level / 10, at
 * least 1). The later ones come from difficulty 28 on, strength 2 and up.
 */
const BOSS_PRESETS: { label: string; bits: number[]; strength: number | null }[] = [
  { label: 'first boss: saw', bits: [1], strength: 1 },
  { label: 'second boss: bazooka', bits: [2], strength: 1 },
  { label: 'third boss: flamethrower', bits: [8], strength: 1 },
  { label: 'later bosses: all five', bits: [1, 2, 4, 8, 16], strength: null },
];
const AWARDS = Object.entries(AwardsManager)
  .filter(([k, v]) => k.startsWith('AWARD_') && typeof v === 'number')
  .map(([k, v]) => [k.slice(6).toLowerCase().replace(/_/g, ' '), v as number] as const);
// Several constants name the same sound (the flamethrower's levels share one loop).
const SOUNDS = [
  ...new Set(
    Object.entries(ScrapAttackAudio)
      .filter(([k, v]) => typeof v === 'string' && k !== 'PLAY')
      .map(([, v]) => v as string),
  ),
].sort();

type El = HTMLElement;

/** How long debris may lie on RoboMe, or RoboMe stay in a pit, before "keep RoboMe free" acts. */
const STUCK_TICKS = 2 * TICKS_PER_SECOND;

/** What a button needs to be pressed: a game in progress, the main menu, or nothing. */
type Needs = 'game' | 'menu' | 'none';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

function section(parent: El, title: string, open = true, cls = ''): El {
  const d = el('details');
  d.open = open;
  d.append(el('summary', title));
  const body = el('div', '', cls ? `body ${cls}` : 'body');
  d.append(body);
  parent.append(d);
  return body;
}

function row(parent: El, ...items: (El | string)[]): El {
  const r = el('div', '', 'row');
  r.append(...items);
  parent.append(r);
  return r;
}

/** A row with a small label at its start. */
function labelled(parent: El, label: string, ...items: (El | string)[]): El {
  return row(parent, el('span', label, 'label'), ...items);
}

/** A field with its name before it. */
function field(name: string, control: El): HTMLLabelElement {
  const l = el('label', '', 'field');
  l.append(name, control);
  return l;
}

function select(options: readonly (string | readonly [string, string])[]): HTMLSelectElement {
  const s = el('select');
  for (const o of options) {
    const [label, value] = typeof o === 'string' ? [o, o] : o;
    const opt = el('option', label);
    opt.value = value;
    s.append(opt);
  }
  return s;
}

function numberInput(value: number, min: number, max: number): HTMLInputElement {
  const i = el('input');
  i.type = 'number';
  i.value = String(value);
  i.min = String(min);
  i.max = String(max);
  i.style.width = '4em';
  return i;
}

function checkbox(label: string, onChange: (on: boolean) => void, checked = false): HTMLLabelElement {
  const l = el('label', '', 'switch');
  const c = el('input');
  c.type = 'checkbox';
  c.checked = checked;
  c.addEventListener('change', () => onChange(c.checked));
  l.append(c, label);
  return l;
}

export class TestPanel {
  private game: GameWrapperInternals | null = null;

  private godMode = true;

  private endlessAmmo = false;

  private infiniteJetpack = false;

  private keepFree = true;

  /** Debris lying on RoboMe, with the tick it was first seen there. */
  private readonly debrisOnRoboMe = new Map<Debris, number>();

  /** The tick RoboMe was first seen in a pit, or -1. */
  private inPitSince = -1;

  private wavesOff = true;

  private hideHud = false;

  private readonly physics: PhysicsView;

  private readonly enemyLabels: EnemyLabels;

  private readonly buttons: { b: HTMLButtonElement; needs: Needs }[] = [];

  private readonly live = new Map<string, El>();

  private weaponRows: { row: El; pips: El[]; text: El }[] = [];

  private speedButtons: { b: HTMLButtonElement; speed: number }[] = [];

  private energyBar!: El;

  private godSwitch!: HTMLInputElement;

  private errorsList!: El;

  private lastInfo = 0;

  /** Whether the stage had the focus when the pointer last went down in the panel. */
  private stageHadFocus = false;

  /** The game seen at the last frame, to tell when a new one starts. */
  private seenGame: GameWrapperInternals | null = null;

  constructor(
    private readonly root: El,
    private readonly player: Player,
    private readonly main: Main,
    private readonly canvas: HTMLCanvasElement,
  ) {
    // The labels go over the physics view: each layer is put right after the stage, so the first made is on top.
    this.enemyLabels = new EnemyLabels(canvas);
    this.physics = new PhysicsView(canvas);
    root.replaceChildren();
    // The game takes input only while the stage has the focus (runtime/input.ts). A button, switch or list used
    // while playing gives the focus back to the stage, so play goes on; used from anywhere else, it lets the focus
    // go, so the arrow keys and Space do not stay on it. Text and number fields keep the focus while typing.
    root.addEventListener(
      'pointerdown',
      () => (this.stageHadFocus = document.activeElement === canvas),
      true,
    );
    root.addEventListener('click', (e) => {
      if (e.target instanceof HTMLButtonElement) this.giveFocusBack(e.target);
    });
    root.addEventListener('change', (e) => {
      const t = e.target;
      if ((t instanceof HTMLInputElement && t.type === 'checkbox') || t instanceof HTMLSelectElement) {
        this.giveFocusBack(t);
      }
    });
    this.build();
    const before = player.onRender;
    player.onRender = () => {
      before?.();
      this.afterFrame();
    };
    this.afterFrame();
  }

  private button(
    parent: El,
    label: string,
    action: () => void,
    needs: Needs = 'game',
    title = '',
    cls = '',
  ): HTMLButtonElement {
    const b = el('button', label, cls);
    b.type = 'button';
    if (title) b.title = title;
    b.addEventListener('click', () => {
      action();
      this.afterFrame(true);
    });
    parent.append(b);
    this.buttons.push({ b, needs });
    return b;
  }

  private liveText(parent: El, key: string): El {
    const s = el('span', '', 'live');
    this.live.set(key, s);
    parent.append(s);
    return s;
  }

  private build(): void {
    const root = this.root;
    const head = el('header', '', 'head');
    const h2 = el('h2', 'Robo Rampage');
    h2.append(el('span', 'test level', 'tag'));
    // The way back to the game page, which links here from its menu (DEBUG LEVEL).
    const back = el('a', 'Normal game', 'back');
    back.href = './';
    back.title = 'The game page, where scores are saved';
    head.append(h2, this.liveText(head, 'state'), back);
    root.append(head);

    const game = section(root, 'Game');
    const start = labelled(game, 'Start');
    this.button(start, 'Start game', () => this.main.startGame(), 'menu', 'From the main menu', 'primary');
    this.godSwitch = this.switchIn(
      start,
      checkbox('god mode', (on) => (this.godMode = on), this.godMode),
    );
    start.append(checkbox('waves off', (on) => (this.wavesOff = on), this.wavesOff));
    const pause = labelled(game, 'Time');
    this.button(
      pause,
      'Pause / resume',
      () => this.togglePause(),
      'game',
      'The game’s own pause (the P key)',
    );
    this.button(
      pause,
      'Freeze',
      () => (this.player.isRunning ? this.player.stop() : this.player.start()),
      'none',
      'Stops the game loop',
    );
    this.button(pause, 'Step 1 frame', () => this.step(), 'none', 'One tick and a render, while frozen');
    const seg = el('span', '', 'seg');
    labelled(game, 'Speed', seg);
    this.speedButtons = [0.25, 0.5, 1, 2, 4].map((speed) => ({
      b: this.button(seg, `${speed}×`, () => (this.player.timeScale = speed), 'none'),
      speed,
    }));
    const end = labelled(game, 'End');
    this.button(end, 'Game over', () => this.gameOver(), 'game', 'Destroys RoboMe (god mode off)', 'danger');
    end.append(el('span', '', 'sep'));
    this.button(end, 'High-score table', () => showHighscoreBox(null, { onClose: () => {} }), 'none');
    this.button(end, 'Save-score box', () => showHighscoreBox(this.score(), { onClose: () => {} }), 'none');

    const waves = section(root, 'Waves');
    row(waves, this.liveText(waves, 'waves'));
    const w = row(waves);
    this.button(w, 'Next wave', () => this.game?._waveManager?.nextWave());
    this.button(w, 'Destroy all enemies', () => this.killEnemies(), 'game', '', 'danger');
    this.button(w, 'Remove debris', () => this.removeDebris());

    const player = section(root, 'RoboMe');
    this.energyBar = el('i');
    const meter = el('span', '', 'meter');
    meter.append(this.energyBar);
    labelled(player, 'Energy', meter, this.liveText(player, 'robome'));
    const p = row(player);
    this.button(p, 'Full energy', () => {
      const r = this.game?._robome;
      if (r) r.health = GlobalSettings.roboMeDefaultHealth;
    });
    p.append(
      checkbox('endless ammunition', (on) => (this.endlessAmmo = on), this.endlessAmmo),
      checkbox('infinite jetpack', (on) => (this.infiniteJetpack = on), this.infiniteJetpack),
    );
    const free = row(player);
    this.button(
      free,
      'Free RoboMe',
      () => this.freeRoboMe(),
      'game',
      'Removes the debris touching RoboMe and fills a pit he cannot get out of',
    );
    free.append(checkbox('keep RoboMe free', (on) => (this.keepFree = on), this.keepFree));

    const weapons = section(root, 'Weapons');
    this.weaponRows = WEAPONS.map((name, i) => {
      const r = row(weapons, el('span', name, 'name'));
      r.classList.add('weapon');
      const pipBox = el('span', '', 'pips');
      const pips = [1, 2, 3, 4].map(() => el('i'));
      pipBox.append(...pips);
      pipBox.title = 'Upgrade level';
      r.append(pipBox);
      this.button(
        r,
        'Upgrade',
        () => this.game?._robome?.upgradeWeapon(i),
        'game',
        'As a pick-up does',
        'small',
      );
      this.button(
        r,
        'Select',
        () => this.game?._robome?.selectWeapon(i),
        'game',
        'As the number key does',
        'small',
      );
      const text = el('span', '', 'live');
      r.append(text);
      return { row: r, pips, text };
    });
    const allMax = row(weapons);
    this.button(allMax, 'All weapons to level 4', () => {
      for (let i = 0; i < WEAPONS.length; i++) {
        for (let n = 0; n < 4; n++) this.game?._robome?.upgradeWeapon(i);
      }
    });

    const spawn = section(root, 'Spawn enemies');
    const kind = select([
      ActorIDs.INSANE_SAW,
      ActorIDs.CRAZY_GUN,
      ActorIDs.BLIMP,
      ActorIDs.DRONE_BOPPER,
      ActorIDs.JUNK,
      ActorIDs.BOSS,
    ]);
    // The game's waves give each robot a level from 0 to 5 (5 in the endless waves). waves.json has a digit per kind,
    // read twice: as on/off bits, and as levels one digit to the left of each kind's own bit (WaveCreator), so the
    // first waves send InsaneSaws and blimps at level 0. Higher levels are never used: CrazyGun and Blimp reload times
    // reach nothing at 7 or 8. The boss reads its level divided by 10, kept between 1 and 5 (RobotFactory.createBoss),
    // so the panel offers a boss strength of 1 to 5 and sends it times 10. Junk has no level, and a drone's level
    // goes to the robot it carries (the drone itself does not read it).
    const level = select(['0', '1', '2', '3', '4', '5']);
    level.value = '1';
    const levelName = el('span', 'level');
    const levelField = el('label', '', 'field');
    levelField.append(levelName, level);
    const count = numberInput(1, 1, 20);
    const side = select([
      ['random side', 'random'],
      ['left', '0'],
      ['right', '1'],
    ]);
    labelled(spawn, 'Enemy', kind, levelField, field('×', count), side);
    // A drone needs a robot to carry: without one it fails (a null symbolID) when it drops its cargo.
    const cargo = select([
      ['carrying an InsaneSaw', ActorIDs.INSANE_SAW],
      ['carrying a CrazyGun', ActorIDs.CRAZY_GUN],
    ]);
    const cargoRow = labelled(spawn, 'Drone', cargo);
    const junk = select(JUNK_TYPES);
    const junkRow = labelled(spawn, 'Junk', junk);
    // The weapons start as the first boss's (a saw). A guns-only boss, the old default, is one the game never
    // sends, and it only drifts, which made standing on it far easier than in play.
    const bossBits = new Set<number>(BOSS_PRESETS[0].bits);
    const preset = select([
      ...BOSS_PRESETS.map((b, i) => [b.label, String(i)] as const),
      ['custom', 'custom'] as const,
    ]);
    const bossRow = labelled(spawn, 'Boss', preset);
    const bossInputs = new Map<number, HTMLInputElement>();
    for (const [name, bit] of BOSS_WEAPONS) {
      const box = checkbox(
        name,
        (on) => {
          if (on) bossBits.add(bit);
          else bossBits.delete(bit);
          // A preset whose weapons these are, or custom.
          const same = BOSS_PRESETS.findIndex(
            (b) => b.bits.length === bossBits.size && b.bits.every((x) => bossBits.has(x)),
          );
          preset.value = same < 0 ? 'custom' : String(same);
        },
        bossBits.has(bit),
      );
      bossInputs.set(bit, box.querySelector('input')!);
      bossRow.append(box);
    }
    preset.addEventListener('change', () => {
      const chosen = BOSS_PRESETS[Number(preset.value)];
      if (!chosen) return;
      bossBits.clear();
      for (const bit of chosen.bits) bossBits.add(bit);
      for (const [bit, input] of bossInputs) input.checked = bossBits.has(bit);
      if (chosen.strength != null) level.value = String(chosen.strength);
    });
    const showOptions = () => {
      // The boss comes in the middle unless a side is chosen (see Spawn below).
      side.options[0].text = kind.value === ActorIDs.BOSS ? 'middle' : 'random side';
      cargoRow.hidden = kind.value !== ActorIDs.DRONE_BOPPER;
      junkRow.hidden = kind.value !== ActorIDs.JUNK;
      bossRow.hidden = kind.value !== ActorIDs.BOSS;
      levelField.hidden = kind.value === ActorIDs.JUNK;
      // No strength 0 for the boss: a level under 20 is strength 1.
      const boss = kind.value === ActorIDs.BOSS;
      level.options[0].hidden = boss;
      if (boss && level.value === '0') level.value = '1';
      levelName.textContent =
        kind.value === ActorIDs.BOSS
          ? 'strength'
          : kind.value === ActorIDs.DRONE_BOPPER
            ? 'cargo level'
            : 'level';
    };
    kind.addEventListener('change', showOptions);
    showOptions();
    this.button(
      labelled(spawn, ''),
      'Spawn',
      () => {
        for (let i = 0; i < Math.max(1, Number(count.value) || 1); i++) {
          const details: Record<string, unknown> = { actor: kind.value, level: Number(level.value) };
          if (side.value !== 'random') details.x = Number(side.value);
          if (kind.value === ActorIDs.DRONE_BOPPER) {
            details.cargo = { details: { actor: cargo.value, level: details.level, required: false } };
          }
          if (kind.value === ActorIDs.JUNK) {
            delete details.level;
            details.type = junk.value;
            if (side.value !== 'random') details.x = side.value === '0' ? 0.1 : 0.9;
          }
          if (kind.value === ActorIDs.BOSS) {
            // The game's waves drop the boss in the middle (WaveCreator: x 0.5). At a side (x 0 or 1, which is
            // also WaveManager's default) it lands outside the cage and walks away from it, so the sides are
            // taken a little inside the walls.
            details.x = side.value === 'random' ? 0.5 : side.value === '0' ? 0.15 : 0.85;
            details.level = Number(level.value) * 10;
            let bits = 0;
            for (const b of bossBits) bits |= b;
            details.weapons = bits.toString(2).padStart(5, '0');
          }
          this.spawn(details);
        }
      },
      'game',
      'Through the wave manager, as a wave does',
      'primary',
    );

    const bonus = section(root, 'Spawn pick-ups', false);
    const bonusWeapon = select(WEAPONS.map((n, i) => [n, String(i)] as const));
    const b = labelled(bonus, 'Weapon', bonusWeapon);
    this.button(b, 'Weapon', () =>
      this.spawn({ actor: ActorIDs.WEAPON_ENABLER, weaponID: Number(bonusWeapon.value) }),
    );
    this.button(b, 'Upgrade', () =>
      this.spawn({ actor: ActorIDs.WEAPON_UPGRADE, weaponID: Number(bonusWeapon.value) }),
    );
    this.button(labelled(bonus, 'Energy'), 'Health pack', () => this.spawn({ actor: ActorIDs.HEALTH_PACK }));

    const awards = section(root, 'Awards', false, 'grid2');
    for (const [name, id] of AWARDS) {
      const r = row(awards, el('span', name, 'name'));
      this.button(
        r,
        'Give',
        () => this.game?._world?.giveAward(id),
        'game',
        'Through AwardsManager, as the game does',
        'small',
      );
      this.button(
        r,
        'Voice',
        () => this.play(this.game?._awardsManager?.getSoundForAwardGiven(id) ?? ''),
        'game',
        'Plays the award’s voice',
        'small',
      );
    }

    const sound = section(root, 'Sounds and messages', false);
    const soundList = select(SOUNDS);
    const s = labelled(sound, 'Sound', soundList);
    this.button(s, 'Play', () => this.play(soundList.value));
    this.button(s, 'Stop', () => this.game?._soundManager?.stop(soundList.value));
    const text = el('input');
    text.placeholder = 'text';
    text.value = 'TEST MESSAGE';
    const m = labelled(sound, 'Message', text);
    this.button(m, 'Show', () => this.game?._world?.requestMessage(new TextMessage(3, text.value, '')));
    // HUD.showWaveTitles has one text field: it shows the title, and the subtitle only when the title is empty.
    row(
      sound,
      el(
        'span',
        'The HUD has one line of text, as in the original: a message shows its title (its subtitle only ' +
          'when it has no title), so there is no subtitle field.',
        'hint',
      ),
    );

    const view = section(root, 'View', false);
    row(
      view,
      checkbox('physics shapes (the original’s debug draw)', (on) => (this.physics.enabled = on)),
      checkbox('hide HUD', (on) => (this.hideHud = on)),
      checkbox('enemy health and level', (on) => (this.enemyLabels.enabled = on)),
    );

    const info = section(root, 'Actors and errors');
    row(info, this.liveText(info, 'actors'));
    this.errorsList = el('ol', '', 'errors');
    info.append(this.errorsList);
  }

  /** Appends a switch from checkbox() and returns its input. */
  private switchIn(parent: El, label: HTMLLabelElement): HTMLInputElement {
    parent.append(label);
    const input = label.querySelector('input');
    if (!input) throw new Error('a switch without its checkbox');
    return input;
  }

  private giveFocusBack(control: HTMLElement): void {
    if (this.stageHadFocus) this.canvas.focus();
    else control.blur();
    this.stageHadFocus = false;
  }

  private spawn(details: Record<string, unknown>): void {
    this.game?._waveManager?.spawnWaveItem(new WaveItem(0, WaveItem.TYPE_ACTOR, details, false));
  }

  private play(id: string): void {
    if (id) this.game?._soundManager?.play(id);
  }

  private score(): number {
    return Math.max(0, Math.round(this.game?._playerScore ?? 123));
  }

  private togglePause(): void {
    const g = this.game;
    if (!g) return;
    if (g._running) g.pause();
    else g.resume();
  }

  private step(): void {
    if (this.player.isRunning) this.player.stop();
    this.player.tick();
    this.player.render();
    this.player.onRender?.();
  }

  private gameOver(): void {
    const g = this.game;
    if (!g?._robome || !g._world) return;
    this.godMode = false;
    this.applySwitches();
    this.godSwitch.checked = false;
    g._world.damageActor(g._robome, 1e9);
  }

  private killEnemies(): void {
    const w = this.game?._world;
    if (!w) return;
    for (const a of [...(w.actors ?? [])]) if (isA(a, EnemyRobot)) w.damageActor(a, 1e7);
  }

  /** Removes every piece of debris touching RoboMe, and fills the pit he stands in if he cannot get out. */
  private freeRoboMe(): void {
    const g = this.game;
    if (!g?._robome || !g._world) return;
    levelPit(g._robome);
    for (const d of debrisTouching(g._robome, false)) g._world.removeActor(d);
  }

  /**
   * The terrain does not merge debris over RoboMe, so many enemies broken at once over him (testing, more than play)
   * can trap him: loose pieces lying on him pin him down, and pieces merged close by on both sides wall him into a
   * pit. A piece that has lain on him, above his middle, for STUCK_TICKS is removed, and a pit he has stood in for
   * STUCK_TICKS is filled up to its lower rim.
   */
  private keepRoboMeFree(g: GameWrapperInternals): void {
    const robo = g._robome;
    if (!this.keepFree || !robo || !g._world) {
      this.debrisOnRoboMe.clear();
      this.inPitSince = -1;
      return;
    }
    const now = clock.ticks;
    if (!pitAround(robo)) this.inPitSince = -1;
    else if (this.inPitSince < 0) this.inPitSince = now;
    else if (now - this.inPitSince >= STUCK_TICKS) {
      levelPit(robo);
      this.inPitSince = -1;
    }
    const onTop = debrisTouching(robo, true);
    for (const d of this.debrisOnRoboMe.keys()) if (!onTop.has(d)) this.debrisOnRoboMe.delete(d);
    for (const d of onTop) {
      const since = this.debrisOnRoboMe.get(d);
      if (since === undefined) {
        this.debrisOnRoboMe.set(d, now);
      } else if (now - since >= STUCK_TICKS) {
        g._world.removeActor(d);
        this.debrisOnRoboMe.delete(d);
      }
    }
  }

  private removeDebris(): void {
    const w = this.game?._world;
    if (!w) return;
    for (const a of [...(w.actors ?? [])]) if (a instanceof Debris) w.removeActor(a);
  }

  /**
   * Wave 1 starts the game music (waves.json: a sound item, GameTheme01, which cross-fades from the title theme).
   * With waves off that item never plays, so it is asked for here, by the same message the wave manager sends.
   */
  private startGameMusic(g: GameWrapperInternals): void {
    g._world?.requestMessage(new SoundMessage(SoundMessage.SOUND, 0, ScrapAttackAudio.GAME_THEME_01, 0, -1));
  }

  /** Holds the switches on the game in progress. */
  private applySwitches(): void {
    const g = this.game;
    if (!g) return;
    applyCheats(g, {
      godMode: this.godMode,
      endlessAmmo: this.endlessAmmo,
      infiniteJetpack: this.infiniteJetpack,
    });
    const wm = g._waveManager as (object & { update?: unknown; pause(): void }) | null;
    if (wm) {
      if (this.wavesOff) {
        if (!Object.prototype.hasOwnProperty.call(wm, 'update')) wm.update = () => {};
        wm.pause();
      } else if (Object.prototype.hasOwnProperty.call(wm, 'update')) {
        delete wm.update;
      }
    }
    this.keepRoboMeFree(g);
    if (g._newHUD) g._newHUD.visible = !this.hideHud;
  }

  private afterFrame(force = false): void {
    this.game = findGame(this.main);
    if (this.game !== this.seenGame) {
      this.seenGame = this.game;
      if (this.game && this.wavesOff) this.startGameMusic(this.game);
    }
    this.applySwitches();
    this.physics.update(this.game);
    this.enemyLabels.update(this.game);
    const now = performance.now();
    if (!force && now - this.lastInfo < 250) return;
    this.lastInfo = now;
    this.updateInfo();
  }

  private updateInfo(): void {
    const g = this.game;
    const menu = mainMenuShown(this.main);
    for (const { b, needs } of this.buttons)
      b.disabled = (needs === 'game' && !g) || (needs === 'menu' && !menu);
    const set = (k: string, t: string) => {
      const e = this.live.get(k);
      if (e && e.textContent !== t) e.textContent = t;
    };
    set(
      'state',
      `${g ? (g._running ? 'in game' : 'in game, paused') : 'on the menus'} · tick ${clock.ticks} · ` +
        `${this.player.fps} fps${this.player.isRunning ? '' : ' · frozen'}`,
    );
    const state = !this.player.isRunning ? 'frozen' : !g ? 'menus' : g._running ? 'game' : 'paused';
    if (this.root.dataset.state !== state) this.root.dataset.state = state;
    for (const { b, speed } of this.speedButtons) b.classList.toggle('on', speed === this.player.timeScale);
    const wm = g?._waveManager;
    set(
      'waves',
      g && wm ? `wave ${g.waveCount} · enemies ${wm._enemyCount} of ${wm._maxEnemyCount} required` : '–',
    );
    const r = g?._robome;
    set(
      'robome',
      r
        ? `${Math.round(r.health)} of ${GlobalSettings.roboMeDefaultHealth} · height ${Math.round(g._playerScore)} ft` +
            (r.jetpack ? ` · jetpack ${Math.round((100 * r.jetpack.fuel) / r.jetpack.fuelMax)}%` : '')
        : '–',
    );
    const energy = r ? Math.max(0, Math.min(1, r.health / GlobalSettings.roboMeDefaultHealth)) : 0;
    const width = `${(energy * 100).toFixed(1)}%`;
    if (this.energyBar.style.width !== width) this.energyBar.style.width = width;
    // The gradient runs red to green over the full bar, so a short bar shows red.
    this.energyBar.style.backgroundSize = `${energy > 0 ? 100 / energy : 100}% 100%`;
    this.weaponRows.forEach(({ row: line, pips, text: s }, i) => {
      const gun = r?.inventory[i];
      const t = !gun
        ? ''
        : gun.upgradeLevel === 0
          ? ' not picked up yet'
          : ` level ${gun.upgradeLevel} · ammo ${gun.ammunition < 0 ? '∞' : gun.ammunition}` +
            (r.weapon === gun ? ' · in hand' : '');
      if (s.textContent !== t) s.textContent = t;
      const level = gun?.upgradeLevel ?? 0;
      pips.forEach((p, n) => p.classList.toggle('on', n < level));
      line.classList.toggle('held', gun != null && r?.weapon === gun);
    });
    set(
      'actors',
      g?._world
        ? actorCensus(g._world)
            .map(([n, c]) => `${n} ${c}`)
            .join(' · ')
        : '–',
    );
    const errs = reportedErrors();
    const lines = errs.slice(-8).map((e) => `tick ${e.tick} [${e.where}] ${errorText(e.error)}`);
    const stubs = stubsSeen();
    const head = `${reportedErrorCount()} errors${stubs.length ? ` · stubs: ${stubs.join(', ')}` : ''}`;
    const key = head + lines.join('\n');
    if (this.errorsList.dataset.key !== key) {
      this.errorsList.dataset.key = key;
      this.errorsList.replaceChildren(el('li', head, 'count'), ...lines.map((l) => el('li', l, 'bad')));
    }
  }
}
