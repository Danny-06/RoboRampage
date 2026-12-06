// The local award store: the stand-in for the portal's awards (docs/deviations.md DV11). The game asks for an award
// with `services.giveAward(id)` whenever one of its 12 conditions is met (AwardsManager has the ids). The portal
// answered SUCCESS with the award for a new one, which the game announces with its "new award" voice, and FAIL for
// one the player already had, which plays the weapon's "on max" voice for the four weapon awards and nothing for the
// others. Here the awards earned stay in the browser's local storage, under `roborampage:awards`, as
// `{ "<id>": "<date earned, ISO>" }`.
//
// The names are the game's own (its voice clips); the descriptions say what the game's code checks.

export const AWARDS_KEY = 'roborampage:awards';

export interface AwardInfo {
  id: number;
  name: string;
  description: string;
}

/** The 12 awards, in the order the awards list shows them (heights, kills, weapons, survival). */
export const AWARD_LIST: readonly AwardInfo[] = [
  { id: 534, name: 'ROBOCITY', description: 'Reach 2000 ft.' },
  { id: 536, name: 'STRATOSPHERE', description: 'Reach 5000 ft.' },
  { id: 535, name: 'SPACE', description: 'Reach 8000 ft.' },
  { id: 538, name: 'TRIPLE KILL', description: 'Destroy 3 robots within 1.5 seconds.' },
  { id: 532, name: 'HUGE KILL', description: 'Destroy 4 robots within 1.5 seconds.' },
  { id: 528, name: 'BIG WRECKAGE', description: 'Destroy a boss.' },
  { id: 533, name: 'MINIGUN ON MAX', description: 'Upgrade the minigun to its top level.' },
  { id: 527, name: 'BAZOOKA ON MAX', description: 'Upgrade the bazooka to its top level.' },
  { id: 531, name: 'FLAMETHROWER ON MAX', description: 'Upgrade the flamethrower to its top level.' },
  { id: 537, name: 'TAZER ON MAX', description: 'Upgrade the tazer to its top level.' },
  { id: 529, name: 'BULLET DODGER', description: 'Go 2 minutes without being hit.' },
  { id: 530, name: 'CLOSE CALL', description: 'Pick up energy with a fifth of it or less left.' },
];

/** The part of the browser's Storage this module uses; tests pass a stand-in. */
export type AwardStorage = Pick<Storage, 'getItem' | 'setItem'>;

/** Awards earned while there is no storage (unit tests, storage refused): kept for the visit only. */
const memory: Record<string, string> = {};

function browserStorage(): AwardStorage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function awardInfo(id: number): AwardInfo | null {
  return AWARD_LIST.find((a) => a.id === id) ?? null;
}

/** The awards earned: id → the date earned (ISO). Anything unreadable counts as none. */
export function loadAwards(storage: AwardStorage | null = browserStorage()): Record<string, string> {
  if (!storage) return { ...memory };
  try {
    // Awards the storage refused to keep still count for the visit.
    const out: Record<string, string> = { ...memory };
    const raw = storage.getItem(AWARDS_KEY);
    if (!raw) return out;
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null || Array.isArray(data)) return out;
    for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
      if (typeof v === 'string' && awardInfo(Number(k))) out[k] = v;
    }
    return out;
  } catch {
    return { ...memory };
  }
}

/**
 * Records award `id` as earned now. Returns true when it is new, false when it was earned before or is not one of
 * the 12.
 */
export function earnAward(
  id: number,
  storage: AwardStorage | null = browserStorage(),
  now: Date = new Date(),
): boolean {
  if (!awardInfo(id)) return false;
  const earned = loadAwards(storage);
  if (earned[String(id)]) return false;
  earned[String(id)] = now.toISOString();
  if (!storage) {
    memory[String(id)] = earned[String(id)];
    return true;
  }
  try {
    storage.setItem(AWARDS_KEY, JSON.stringify(earned));
  } catch {
    // Storage full or refused: the award still counts for this visit.
    memory[String(id)] = earned[String(id)];
  }
  return true;
}

/** Forgets the awards kept for the visit only (unit tests, which run without storage). */
export function clearVisitAwards(): void {
  for (const k of Object.keys(memory)) delete memory[k];
}
