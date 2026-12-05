// The page's additions over the game (docs/deviations.md DV7, DV8), laid over the stage as page HTML in stage
// pixels (600 x 600) and scaled with the canvas, as the high-score box is (DV6):
// - the main menu: DOWNLOAD WALLPAPERS and PLAY MORE GAMES are hidden (they opened miniclip.com pages); in their
//   place, DEBUG LEVEL (the test level; on the test level, NORMAL GAME goes back) and SETTINGS;
// - the settings box: hide the MINICLIP logo during play, and cheat mode;
// - in cheat mode, a CHEATS button during play opens a menu with god mode, endless ammunition and an infinite
//   jetpack, and a CHEATS badge stays on the stage, on the menu and in the game. A game started in cheat mode saves
//   no scores; neither does a game on the test level (`settings.ts`, `setScoresOff`);
// - on the game's PAUSED screen, MAIN MENU leaves the game for the menu (DV10).
// Everything runs after each rendered frame (Player.onRender) and reads the game through `game.ts`.
import type { Main } from '../game/Main';
import type { Player } from '../runtime/player';
import { applyCheats, fillHealth, maxWeapons } from './cheats';
import {
  findGame,
  gamePaused,
  mainMenuButton,
  mainMenuShown,
  miniclipLogo,
  quitToMainMenu,
  type GameWrapperInternals,
} from './game';
import { cheatSwitches, loadSettings, saveSettings, setScoresOff, type CheatSwitches } from './settings';

const STAGE = 600;
const FONT = '"swf-roborampage_original-298", Impact, sans-serif';

/** Where the hidden menu buttons were (MainMenuScreen, stage pixels): the new ones take their places. */
const MENU_SLOTS = [
  { left: 219, top: 511, width: 155, height: 48 },
  { left: 379, top: 511, width: 155, height: 48 },
];

export interface ExtrasOptions {
  /** The game page, or the test level (whose panel has the cheats, and whose games never save scores). */
  page: 'game' | 'test';
}

const CSS = `
#rr-extras { position: fixed; width: ${STAGE}px; height: ${STAGE}px; transform-origin: 0 0; z-index: 4;
  pointer-events: none; font: 18px ${FONT}; color: #fff; user-select: none; }
#rr-extras > * { pointer-events: auto; }
#rr-extras [hidden] { display: none !important; }
#rr-extras button { font-family: ${FONT}; cursor: pointer; }
#rr-extras .menu-button { position: absolute; padding: 3px 6px 0; line-height: 0.92; font-size: 21px;
  letter-spacing: 0.5px; color: #fff; border: 2px solid #14110a; border-radius: 3px;
  background:
    radial-gradient(9px 6px at 12% 25%, #8a7442 70%, transparent 74%),
    radial-gradient(14px 8px at 30% 70%, #241f12 70%, transparent 74%),
    radial-gradient(11px 7px at 47% 22%, #5d6a2c 70%, transparent 74%),
    radial-gradient(16px 9px at 63% 62%, #8a7442 70%, transparent 74%),
    radial-gradient(10px 6px at 78% 30%, #241f12 70%, transparent 74%),
    radial-gradient(13px 8px at 92% 75%, #5d6a2c 70%, transparent 74%),
    radial-gradient(8px 5px at 5% 80%, #241f12 70%, transparent 74%),
    radial-gradient(12px 7px at 55% 92%, #3a3119 70%, transparent 74%),
    radial-gradient(10px 7px at 88% 8%, #6e5c33 70%, transparent 74%),
    linear-gradient(#4f4426, #3a321b);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,0.12), inset 0 -6px 10px rgba(0,0,0,0.35), 0 2px 0 rgba(0,0,0,0.5);
  text-shadow: -2px 0 #000, 2px 0 #000, 0 -2px #000, 0 2px #000, -1px -1px #000, 1px 1px #000, 0 3px 2px #000; }
#rr-extras .menu-button:hover { filter: brightness(1.18); }
#rr-extras .menu-button:active { transform: translateY(1px); }
#rr-extras .quit-button { position: absolute; padding: 4px 0 0; font-size: 20px; letter-spacing: 1px; color: #fff;
  background: rgba(0, 0, 0, 0.35); border: 2px solid rgba(255, 255, 255, 0.85); border-radius: 22px;
  text-shadow: 0 2px 0 rgba(0, 0, 0, 0.6); transition: background 0.12s, color 0.12s; }
#rr-extras .quit-button:hover { background: #fff; color: #1a1712; text-shadow: none; }
#rr-extras .quit-button:active { transform: translateY(1px); }
#rr-extras .badge { position: absolute; left: 8px; top: 44px; padding: 2px 6px 0; font-size: 12px;
  letter-spacing: 1px; color: #1a0d00; background: #ffcc33; border: 2px solid #000; border-radius: 4px;
  box-shadow: 0 2px 0 rgba(0,0,0,0.6); pointer-events: none; }
#rr-extras .cheat-button { position: absolute; left: 434px; top: 565px; width: 86px; height: 31px;
  padding: 2px 0 0; font-size: 16px; letter-spacing: 1px; color: #1a0d00; background: linear-gradient(#ffd75a, #e0a514);
  border: 2px solid #000; border-radius: 6px; box-shadow: inset 0 1px 0 rgba(255,255,255,0.5); }
#rr-extras .cheat-button:hover { filter: brightness(1.1); }
#rr-extras .panel { position: absolute; box-sizing: border-box; background: rgba(20, 18, 15, 0.96);
  border: 2px solid #b88a2a; border-radius: 8px; box-shadow: 0 8px 28px rgba(0,0,0,0.75); overflow: hidden; }
#rr-extras .panel-head { display: flex; align-items: center; justify-content: space-between;
  padding: 7px 8px 5px 14px; background: linear-gradient(#3a3324, #24201a); border-bottom: 1px solid #5b4a26; }
#rr-extras .panel-title { font-size: 20px; color: #ffcc33; letter-spacing: 1px; text-shadow: 0 2px 0 #000; }
#rr-extras .close { width: 24px; height: 24px; padding: 0; font: 16px/22px system-ui, sans-serif; color: #d8d2c4;
  background: transparent; border: 1px solid transparent; border-radius: 5px; }
#rr-extras .close:hover { color: #fff; border-color: #5b4a26; background: rgba(255,255,255,0.06); }
#rr-extras .panel-body { display: flex; flex-direction: column; gap: 9px; padding: 11px 14px 13px; }
#rr-extras .section { margin-top: 3px; padding-top: 9px; border-top: 1px solid #3a352a; font-size: 13px;
  letter-spacing: 1px; color: #c9a14a; }
#rr-extras .note { font: 12px/1.35 system-ui, 'Segoe UI', sans-serif; color: #a9a39a; }
#rr-extras label.switch { display: flex; align-items: center; justify-content: space-between; gap: 14px;
  font-size: 15px; letter-spacing: 0.5px; cursor: pointer; }
#rr-extras label.switch input { order: 2; appearance: none; flex: none; position: relative; width: 34px;
  height: 18px; margin: 0; border-radius: 9px; background: #4a4740; box-shadow: inset 0 1px 2px rgba(0,0,0,0.6);
  cursor: pointer; transition: background 0.12s; }
#rr-extras label.switch input::before { content: ''; position: absolute; top: 2px; left: 2px; width: 14px;
  height: 14px; border-radius: 50%; background: #d8d2c4; transition: transform 0.12s; }
#rr-extras label.switch input:checked { background: #5aa02c; }
#rr-extras label.switch input:checked::before { transform: translateX(16px); background: #fff; }
#rr-extras .actions { display: flex; gap: 8px; }
#rr-extras .action { flex: 1 1 0; min-width: 0; padding: 6px 4px 4px; font-size: 13px; white-space: nowrap;
  overflow: hidden; text-overflow: ellipsis; letter-spacing: 0; color: #fff;
  background: linear-gradient(#5f9f33, #33681a); border: 1px solid #142b08; border-radius: 5px;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.25); text-shadow: 0 1px 0 rgba(0,0,0,0.6); }
#rr-extras .action:hover { filter: brightness(1.12); }
#rr-extras .action:active { transform: translateY(1px); }
#rr-extras .backdrop { position: absolute; inset: 0; background: rgba(0,0,0,0.35); }
`;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

function button(cls: string, text: string, onClick: () => void): HTMLButtonElement {
  const b = el('button', cls, text);
  b.type = 'button';
  b.addEventListener('click', () => {
    // The game takes keys from the window: a focused button would take Space and Enter.
    b.blur();
    onClick();
  });
  return b;
}

function toggle(label: string, checked: boolean, onChange: (on: boolean) => void): HTMLLabelElement {
  const l = el('label', 'switch');
  const c = el('input');
  c.type = 'checkbox';
  c.checked = checked;
  c.addEventListener('change', () => {
    c.blur();
    onChange(c.checked);
  });
  l.append(c, label);
  return l;
}

export function attachExtras(player: Player, main: Main, canvas: HTMLElement, options: ExtrasOptions): void {
  const settings = loadSettings();
  if (!document.getElementById('rr-extras-style')) {
    const style = el('style');
    style.id = 'rr-extras-style';
    style.textContent = CSS;
    document.head.append(style);
  }
  const layer = el('div');
  layer.id = 'rr-extras';
  // Keys and clicks on the additions are theirs: the game listens on the window.
  const keep = (e: Event) => e.stopPropagation();
  for (const type of ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'wheel']) {
    layer.addEventListener(type, keep);
  }
  // No browser menu on a right click over the additions either, as over the stage (runtime/input.ts).
  layer.addEventListener('contextmenu', (e) => e.preventDefault());
  document.body.append(layer);

  let placed = '';
  const place = () => {
    const r = canvas.getBoundingClientRect();
    const key = `${r.left},${r.top},${r.width}`;
    if (key === placed) return;
    placed = key;
    layer.style.left = `${r.left}px`;
    layer.style.top = `${r.top}px`;
    layer.style.transform = `scale(${(r.width > 0 ? r.width : STAGE) / STAGE})`;
  };

  // The main menu's new buttons.
  const otherPage = options.page === 'game' ? 'test-level.html' : './';
  const menuButtons = [
    button('menu-button', options.page === 'game' ? 'DEBUG LEVEL' : 'NORMAL GAME', () => {
      location.href = otherPage;
    }),
    button('menu-button', 'SETTINGS', () => openSettings()),
  ];
  menuButtons.forEach((b, i) => {
    const s = MENU_SLOTS[i];
    Object.assign(b.style, {
      left: `${s.left}px`,
      top: `${s.top}px`,
      width: `${s.width}px`,
      height: `${s.height}px`,
    });
    b.hidden = true;
    layer.append(b);
  });
  menuButtons[0].dataset.extra = 'other-page';
  menuButtons[1].dataset.extra = 'settings';

  const badge = el(
    'div',
    'badge',
    options.page === 'test' ? 'TEST LEVEL · NO SCORES' : 'CHEATS ON · NO SCORES',
  );
  badge.hidden = true;
  layer.append(badge);

  /** A panel with a title bar and a close button. */
  const panel = (title: string, onClose: () => void) => {
    const p = el('div', 'panel');
    p.setAttribute('role', 'dialog');
    p.setAttribute('aria-label', title);
    const head = el('div', 'panel-head');
    const close = button('close', '✕', onClose);
    close.setAttribute('aria-label', 'Close');
    head.append(el('div', 'panel-title', title.toUpperCase()), close);
    const body = el('div', 'panel-body');
    p.append(head, body);
    return { p, body };
  };

  // The settings box, in the middle of the menu.
  let settingsBox: HTMLElement | null = null;
  const closeSettings = () => {
    settingsBox?.remove();
    settingsBox = null;
  };
  const openSettings = () => {
    if (settingsBox) return;
    const box = el('div');
    const backdrop = el('div', 'backdrop');
    backdrop.addEventListener('click', closeSettings);
    const { p, body } = panel('Settings', closeSettings);
    Object.assign(p.style, { left: '130px', top: '170px', width: '340px' });
    body.append(
      toggle('Hide MINICLIP logo in game', settings.hideMiniclip, (on) => {
        settings.hideMiniclip = on;
        saveSettings(settings);
      }),
      el('div', 'section', 'CHEATS'),
      toggle('Cheat mode', settings.cheats, (on) => {
        settings.cheats = on;
        saveSettings(settings);
      }),
      el(
        'div',
        'note',
        options.page === 'test'
          ? 'Adds a cheat menu in the game page. The test level never saves scores; its panel has the cheats.'
          : 'Adds a cheat menu in the game. Games started with cheats on save no scores.',
      ),
    );
    box.append(backdrop, p);
    layer.append(box);
    settingsBox = box;
  };

  // The cheat button and menu during play (cheat mode, game page only), over the bottom right.
  // MAIN MENU on the PAUSED screen, below its "CLICK TO CONTINUE" (DV10). The click stays on this button: the
  // layer keeps pointer events from the stage, so it does not also resume the game.
  // White text in an outlined pill, as the PAUSED screen's own white text, not a menu tile.
  const quitButton = button('quit-button', 'MAIN MENU', () => {
    if (game) quitToMainMenu(main, game);
  });
  Object.assign(quitButton.style, { left: '205px', top: '462px', width: '190px', height: '42px' });
  quitButton.hidden = true;
  layer.append(quitButton);

  const cheatButton = button('cheat-button', 'CHEATS', () => toggleCheatMenu());
  cheatButton.hidden = true;
  layer.append(cheatButton);
  let cheatMenu: HTMLElement | null = null;
  let pausedByMenu = false;
  let game: GameWrapperInternals | null = null;
  const closeCheatMenu = () => {
    cheatMenu?.remove();
    cheatMenu = null;
    if (pausedByMenu && game && !game._running) game.resume();
    pausedByMenu = false;
  };
  const toggleCheatMenu = () => {
    if (cheatMenu) {
      closeCheatMenu();
      return;
    }
    const { p, body } = panel('Cheats', closeCheatMenu);
    Object.assign(p.style, { right: '4px', bottom: '40px', width: '300px' });
    const sw = (label: string, key: keyof CheatSwitches) =>
      toggle(label, cheatSwitches[key], (on) => {
        cheatSwitches[key] = on;
      });
    const actions = el('div', 'actions');
    actions.append(
      button('action', 'Fill health', () => {
        if (game) fillHealth(game);
      }),
      button('action', 'Max weapons', () => {
        if (game) maxWeapons(game);
      }),
    );
    body.append(
      sw('God mode', 'godMode'),
      sw('Endless ammo', 'endlessAmmo'),
      sw('Infinite jetpack', 'infiniteJetpack'),
      actions,
      el('div', 'note', 'This game saves no score.'),
    );
    layer.append(p);
    cheatMenu = p;
    if (game?._running) {
      game.pause();
      pausedByMenu = true;
    }
  };

  let seenGame: GameWrapperInternals | null = null;
  const afterFrame = () => {
    place();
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
      cheatMenu.remove();
      cheatMenu = null;
      pausedByMenu = false;
    }
    const onMenu = mainMenuShown(main);
    for (const name of ['btnDownloadWallpapers', 'btnPlayMoreGames']) {
      const b = onMenu ? mainMenuButton(main, name) : null;
      if (b && b.visible) b.visible = false;
    }
    for (const b of menuButtons) b.hidden = !onMenu;
    if (!onMenu && settingsBox) {
      settingsBox.remove();
      settingsBox = null;
    }
    const cheatsOn = options.page === 'game' && settings.cheats;
    badge.hidden = options.page === 'test' ? !game : !(cheatsOn && (onMenu || game));
    cheatButton.hidden = !(cheatsOn && game);
    // Paused by the player, not by the cheat menu (which has its own way back).
    quitButton.hidden = !(game && !cheatMenu && gamePaused(game));
    if (game && cheatsOn) applyCheats(game, cheatSwitches);
    const logo = miniclipLogo(main);
    if (logo) {
      const show = !(settings.hideMiniclip && game);
      if (logo.visible !== show) logo.visible = show;
    }
  };
  const before = player.onRender;
  player.onRender = () => {
    before?.();
    afterFrame();
  };
  window.addEventListener('resize', place);
  afterFrame();
}
