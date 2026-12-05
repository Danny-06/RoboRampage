// The page's settings and the cheat mode (docs/deviations.md DV8). Kept in the browser's local storage under
// `roborampage:settings`, apart from the game's saved data. This module reads nothing of the game, so the ported
// classes that ask whether scores count (GameServices, GameWrapper.finishGame) can import it without a cycle.

export interface Settings {
  /** Hide the MINICLIP logo at the bottom of the stage while a game is in progress. */
  hideMiniclip: boolean;
  /** Cheat mode: a CHEATS button in the game; games played in it save no scores. */
  cheats: boolean;
}

/** The cheats that can be switched on in a game played in cheat mode. */
export interface CheatSwitches {
  godMode: boolean;
  endlessAmmo: boolean;
  infiniteJetpack: boolean;
}

const KEY = 'roborampage:settings';

const DEFAULTS: Settings = { hideMiniclip: false, cheats: false };

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    const v: unknown = raw ? JSON.parse(raw) : null;
    if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>;
      return {
        hideMiniclip: o.hideMiniclip === true,
        cheats: o.cheats === true,
      };
    }
  } catch {
    // Storage refused or a broken value: the defaults.
  }
  return { ...DEFAULTS };
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Storage refused (private mode, quota): the settings hold for this visit only.
  }
}

/** The cheats switched on in the cheat menu; they hold from game to game for this visit. */
export const cheatSwitches: CheatSwitches = { godMode: false, endlessAmmo: false, infiniteJetpack: false };

/** Why the game in progress saves no scores, or null when it does. Set when a game starts. */
let scoresOff: string | null = null;

export function setScoresOff(reason: string | null): void {
  scoresOff = reason;
}

/** Why the game in progress saves no scores (cheat mode, the test level), or null when it does. */
export function scoresOffReason(): string | null {
  return scoresOff;
}
