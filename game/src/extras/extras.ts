// The page's additions to the game (docs/deviations.md DV7, DV8, DV10), drawn in the game on the additions' layer
// (src/ui) with the game's own display classes and the HUD's font:
// - the main menu: DOWNLOAD WALLPAPERS and PLAY MORE GAMES (they opened miniclip.com pages) keep their art and take
//   new labels and jobs: DEBUG LEVEL (the test level; on the test level, NORMAL GAME goes back) and SETTINGS;
// - the settings box: hide the MINICLIP logo during play, and cheat mode;
// - in cheat mode, a CHEATS button during play opens a menu with god mode, endless ammunition and an infinite
//   jetpack, and a CHEATS badge stays on the stage, on the menu and in the game. A game started in cheat mode saves
//   no scores; neither does a game on the test level (`settings.ts`, `setScoresOff`);
// - on the game's PAUSED screen, MAIN MENU leaves the game for the menu (DV10).
// Everything runs after each rendered frame (Player.onRender) and reads the game through `game.ts`.
import type { DisplayObject } from '../flash/display/DisplayObject';
import type { SimpleButton } from '../flash/display/SimpleButton';
import { Sprite } from '../flash/display/Sprite';
import { MouseEvent } from '../flash/events/MouseEvent';
import { TextField } from '../flash/text/TextField';
import type { Main } from '../game/Main';
import type { Player } from '../runtime/player';
import { attachUi, nameWidget, uiRoot } from '../ui/root';
import {
  actionButton,
  blocker,
  cheatButton,
  Panel,
  pillButton,
  roundRect,
  shape,
  switchRow,
  text,
} from '../ui/widgets';
import { applyCheats, fillHealth, maxWeapons } from './cheats';
import {
  findGame,
  gamePaused,
  mainMenuShown,
  miniclipLogo,
  quitToMainMenu,
  takeOverMenuButton,
  type GameWrapperInternals,
} from './game';
import { cheatSwitches, loadSettings, saveSettings, setScoresOff, type CheatSwitches } from './settings';

const STAGE = 600;

export interface ExtrasOptions {
  /** The game page, or the test level (whose panel has the cheats, and whose games never save scores). */
  page: 'game' | 'test';
}

/**
 * Gives one of the menu's portal buttons a new label in all its states. Each state keeps the layers of the
 * button's background art (symbol 103, the same size as the hit shape) and loses the rest: the old label and PLAY
 * MORE GAMES' extra mark. The states differ: up and over have three background layers, down (pressed) has two,
 * with the label third. The new label goes in place of the old one, centred on the art.
 */
function relabel(b: SimpleButton, label: string): () => string[][] {
  const hit = b.hitTestState;
  const size = hit ? hit.getBounds(hit) : null;
  const isArt = (o: DisplayObject, state: Sprite) => {
    const r = o.getBounds(state);
    return !!size && Math.abs(r.width - size.width) < 1 && Math.abs(r.height - size.height) < 1;
  };
  for (const state of [b.upState, b.overState, b.downState]) {
    if (!(state instanceof Sprite)) continue;
    for (let i = state.numChildren - 1; i >= 0; i--) {
      if (!isArt(state.getChildAt(i), state)) state.removeChildAt(i);
    }
    const art = state.getBounds(state);
    const t = text(label, {
      size: 21,
      width: art.width,
      wrap: true,
      leading: -6,
      align: 'center',
      letterSpacing: 0.5,
      outline: true,
    });
    t.x = art.x;
    t.y = art.y + Math.round((art.height - t.height) / 2) + 2;
    state.addChild(t);
  }
  // For the smoke tests: what each state holds besides the art (only the new label).
  return () =>
    [b.upState, b.overState, b.downState].map((state) => {
      if (!(state instanceof Sprite)) return [];
      const extra: string[] = [];
      for (let i = 0; i < state.numChildren; i++) {
        const c = state.getChildAt(i);
        // instanceof, not the class name: the build shortens class names.
        // A two-line label's box can be the art's size, so text fields are counted first.
        if (c instanceof TextField) extra.push('TextField');
        else if (!isArt(c, state)) extra.push('other');
      }
      return extra;
    });
}

export function attachExtras(player: Player, main: Main, _canvas: HTMLElement, options: ExtrasOptions): void {
  attachUi(player);
  const root = uiRoot()!;
  const settings = loadSettings();
  const layer = new Sprite();
  layer.name = 'extras';
  layer.mouseEnabled = false;
  root.addChildAt(layer, 0);

  // The main menu's buttons: the portal buttons of each menu that shows, taken over once.
  const otherPage = options.page === 'game' ? 'test-level.html' : './';
  // On two lines where one is too wide for the art, as the menu's own HIGH SCORES.
  const otherLabel = options.page === 'game' ? 'DEBUG\rLEVEL' : 'NORMAL\rGAME';
  const takenOver = new WeakSet<SimpleButton>();
  const takeOverMenu = () => {
    const pairs = [
      ['btnDownloadWallpapers', otherLabel, 'menu:other-page', () => (location.href = otherPage)],
      ['btnPlayMoreGames', 'SETTINGS', 'menu:settings', () => openSettings()],
    ] as const;
    for (const [name, label, id, act] of pairs) {
      const b = takeOverMenuButton(main, name);
      if (!b || takenOver.has(b)) continue;
      takenOver.add(b);
      const layers = relabel(b, label);
      b.addEventListener(MouseEvent.CLICK, () => act());
      nameWidget(id, b, () => label.replace('\r', ' '), layers);
    }
  };

  // The badge: a game that saves no score says so, at the top left under the HUD's energy bar.
  const badgeText = options.page === 'test' ? 'TEST LEVEL · NO SCORES' : 'CHEATS ON · NO SCORES';
  const badge = new Sprite();
  badge.mouseEnabled = false;
  badge.mouseChildren = false;
  const badgeLabel = text(badgeText, { size: 12, color: 0x1a0d00, letterSpacing: 1 });
  const bw = Math.ceil(badgeLabel.textWidth) + 16;
  badge.addChild(
    shape((g) => {
      roundRect(g, 0, 2, bw, 20, 4, 0x000000, 0.6);
      roundRect(g, 0, 0, bw, 20, 4, 0xffcc33, 1, { width: 2, color: 0x000000 });
    }),
  );
  badgeLabel.x = 6;
  // The capitals (8 px high) sit low in the field's box, so the box is set 1 px from the pill's top: that leaves 5 px
  // of yellow above and below them (measured from the drawn pixels).
  badgeLabel.y = 1;
  badge.addChild(badgeLabel);
  badge.x = 8;
  badge.y = 44;
  badge.visible = false;
  layer.addChild(badge);
  nameWidget('badge', badge, () => badgeText);

  // The settings box, in the middle of the menu, over a dimmed stage; a click outside closes it.
  let settingsBox: Sprite | null = null;
  const closeSettings = () => {
    settingsBox?.parent?.removeChild(settingsBox);
    settingsBox = null;
  };
  const openSettings = () => {
    if (settingsBox) return;
    const box = new Sprite();
    box.addChild(blocker(STAGE, STAGE, 0.35, closeSettings));
    const p = new Panel('Settings', 340, closeSettings);
    const w = p.innerWidth;
    const hide = switchRow(
      'Hide MINICLIP logo in game',
      w,
      () => settings.hideMiniclip,
      (on) => {
        settings.hideMiniclip = on;
        saveSettings(settings);
      },
    );
    p.add(hide);
    p.section('CHEATS');
    const cheat = switchRow(
      'Cheat mode',
      w,
      () => settings.cheats,
      (on) => {
        settings.cheats = on;
        saveSettings(settings);
      },
    );
    p.add(cheat);
    p.note(
      options.page === 'test'
        ? 'Adds a cheat menu in the game page. The test level never saves scores; its panel has the cheats.'
        : 'Adds a cheat menu in the game. Games started with cheats on save no scores.',
    );
    p.finish();
    p.x = 130;
    p.y = 170;
    box.addChild(p);
    layer.addChild(box);
    settingsBox = box;
    nameWidget('settings', p, () => 'SETTINGS');
    nameWidget('settings:close', p.closeButton, () => 'Close');
    nameWidget(
      'settings:hide-miniclip',
      hide,
      () => 'Hide MINICLIP logo in game',
      () => settings.hideMiniclip,
    );
    nameWidget(
      'settings:cheat-mode',
      cheat,
      () => 'Cheat mode',
      () => settings.cheats,
    );
  };

  // MAIN MENU on the PAUSED screen, below its "CLICK TO CONTINUE" (DV10). Its click stops at the additions' layer,
  // so it does not also resume the game.
  let game: GameWrapperInternals | null = null;
  const quitButton = pillButton('MAIN MENU', 190, 42, () => {
    if (game) quitToMainMenu(main, game);
  });
  quitButton.x = 205;
  quitButton.y = 462;
  quitButton.visible = false;
  layer.addChild(quitButton);
  nameWidget('quit', quitButton, () => 'MAIN MENU');

  // The cheat button and menu during play (cheat mode, game page only), over the bottom right.
  const cheatsButton = cheatButton('CHEATS', 86, 31, () => toggleCheatMenu());
  cheatsButton.x = 434;
  cheatsButton.y = 565;
  cheatsButton.visible = false;
  layer.addChild(cheatsButton);
  nameWidget('cheats-button', cheatsButton, () => 'CHEATS');
  let cheatMenu: Panel | null = null;
  let pausedByMenu = false;
  const dropCheatMenu = () => {
    cheatMenu?.parent?.removeChild(cheatMenu);
    cheatMenu = null;
  };
  const closeCheatMenu = () => {
    dropCheatMenu();
    if (pausedByMenu && game && !game._running) game.resume();
    pausedByMenu = false;
  };
  const toggleCheatMenu = () => {
    if (cheatMenu) {
      closeCheatMenu();
      return;
    }
    const p = new Panel('Cheats', 300, closeCheatMenu);
    const w = p.innerWidth;
    const switches: [string, keyof CheatSwitches, string][] = [
      ['God mode', 'godMode', 'cheats:god-mode'],
      ['Endless ammo', 'endlessAmmo', 'cheats:endless-ammo'],
      ['Infinite jetpack', 'infiniteJetpack', 'cheats:infinite-jetpack'],
    ];
    for (const [label, key, id] of switches) {
      const s = switchRow(
        label,
        w,
        () => cheatSwitches[key],
        (on) => {
          cheatSwitches[key] = on;
        },
      );
      p.add(s);
      nameWidget(
        id,
        s,
        () => label,
        () => cheatSwitches[key],
      );
    }
    const half = Math.floor((w - 8) / 2);
    const actions = new Sprite();
    const fill = actionButton('Fill health', half, 28, 13, () => {
      if (game) fillHealth(game);
    });
    const max = actionButton('Max weapons', half, 28, 13, () => {
      if (game) maxWeapons(game);
    });
    max.x = w - half;
    actions.addChild(fill);
    actions.addChild(max);
    p.add(actions, 8);
    p.note('This game saves no score.');
    const h = p.finish();
    p.x = STAGE - 4 - 300;
    p.y = STAGE - 40 - h;
    layer.addChild(p);
    cheatMenu = p;
    nameWidget('cheats', p, () => 'CHEATS');
    nameWidget('cheats:close', p.closeButton, () => 'Close');
    nameWidget('cheats:fill-health', fill, () => 'Fill health');
    nameWidget('cheats:max-weapons', max, () => 'Max weapons');
    if (game?._running) {
      game.pause();
      pausedByMenu = true;
    }
  };

  let seenGame: GameWrapperInternals | null = null;
  const afterFrame = () => {
    game = findGame(main);
    if (game !== seenGame) {
      seenGame = game;
      // A new game: whether it saves scores is fixed now (settings change only on the menu).
      if (game) setScoresOff(options.page === 'test' ? 'test level' : settings.cheats ? 'cheats' : null);
      if (!game) closeCheatMenu();
    }
    // The menu is open only while the game is paused: the game's own resume (a click on the PAUSED screen, the
    // pause button, P) closes it.
    if (cheatMenu && game?._running) {
      dropCheatMenu();
      pausedByMenu = false;
    }
    const onMenu = mainMenuShown(main);
    if (onMenu) takeOverMenu();
    if (!onMenu && settingsBox) closeSettings();
    const cheatsOn = options.page === 'game' && settings.cheats;
    show(badge, options.page === 'test' ? !!game : cheatsOn && (onMenu || !!game));
    show(cheatsButton, cheatsOn && !!game);
    // Paused by the player, not by the cheat menu (which has its own way back).
    show(quitButton, !!game && !cheatMenu && gamePaused(game));
    if (game && cheatsOn) applyCheats(game, cheatSwitches);
    const logo = miniclipLogo(main);
    if (logo) {
      const showLogo = !(settings.hideMiniclip && game);
      if (logo.visible !== showLogo) logo.visible = showLogo;
    }
  };
  const before = player.onRender;
  player.onRender = () => {
    before?.();
    afterFrame();
  };
  afterFrame();
}

function show(o: DisplayObject, on: boolean): void {
  if (o.visible !== on) o.visible = on;
}
