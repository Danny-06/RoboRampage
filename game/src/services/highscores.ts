// The local high-score table that replaces the portal's online one (PLAN.md question 3, docs/deviations.md DV6).
// Kept in the browser's local storage under `roborampage:highscores`, apart from the game's saved data. Every
// score saved is kept (up to MAX_KEPT), each with an optional name and the date it was set; the box shows the top
// ten. The last name typed is remembered under `roborampage:highscore-name` and offered next time.

export interface HighscoreEntry {
  /** Height in feet, as `ScreenContainer.totalScore` gives it. */
  score: number;
  /** Optional: an empty string when none was typed. */
  name: string;
  /** When it was saved, as an ISO 8601 string. */
  date: string;
}

export const STORAGE_KEY = 'roborampage:highscores';
export const NAME_KEY = 'roborampage:highscore-name';
export const MAX_NAME_LENGTH = 20;
export const MAX_KEPT = 100;
export const SHOWN = 10;

/** The part of the browser's Storage this module uses; tests pass a stand-in. */
export type HighscoreStorage = Pick<Storage, 'getItem' | 'setItem'>;

function browserStorage(): HighscoreStorage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function isEntry(v: unknown): v is HighscoreEntry {
  if (typeof v !== 'object' || v === null) return false;
  const e = v as Record<string, unknown>;
  return (
    typeof e.score === 'number' &&
    Number.isFinite(e.score) &&
    typeof e.name === 'string' &&
    typeof e.date === 'string'
  );
}

/** The saved table, best first. Anything unreadable counts as an empty table. */
export function loadHighscores(storage: HighscoreStorage | null = browserStorage()): HighscoreEntry[] {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return [];
    const list: unknown = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list.filter(isEntry).sort((a, b) => b.score - a.score);
  } catch {
    return [];
  }
}

/** Trims a typed name to one line of at most MAX_NAME_LENGTH characters. */
export function cleanName(name: string): string {
  return name.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_LENGTH).trim();
}

/**
 * Adds a score and saves the table. An equal score set earlier stays ahead. Returns the table and the new
 * entry's place in it (0 for the best), or -1 when the table is full and the score is below all of it.
 */
export function addHighscore(
  score: number,
  name: string,
  date: Date = new Date(),
  storage: HighscoreStorage | null = browserStorage(),
): { list: HighscoreEntry[]; index: number } {
  const list = loadHighscores(storage);
  const entry: HighscoreEntry = { score, name: cleanName(name), date: date.toISOString() };
  let index = list.findIndex((e) => e.score < score);
  if (index < 0) index = list.length;
  list.splice(index, 0, entry);
  if (list.length > MAX_KEPT) list.length = MAX_KEPT;
  if (index >= MAX_KEPT) index = -1;
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(list));
    storage?.setItem(NAME_KEY, entry.name);
  } catch {
    // Storage refused (private mode, quota): the score shows now and is gone after this visit.
  }
  return { list, index };
}

/** The name typed last time, or an empty string. */
export function lastName(storage: HighscoreStorage | null = browserStorage()): string {
  try {
    return cleanName(storage?.getItem(NAME_KEY) ?? '');
  } catch {
    return '';
  }
}
