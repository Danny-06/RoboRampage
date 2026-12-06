import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { setScoresOff } from '../../src/extras/settings';
import { EventDispatcher } from '../../src/flash/events/EventDispatcher';
import type { Event } from '../../src/flash/events/Event';
import type { World } from '../../src/game/com/miniclip/box2dgame/World';
import { GameEvent } from '../../src/game/com/miniclip/box2dgame/events/GameEvent';
import { AwardsManager } from '../../src/game/com/miniclip/scrapattack/awards/AwardsManager';
import { ScrapAttackAudio } from '../../src/game/com/miniclip/scrapattack/sound/ScrapAttackAudio';
import { deliverQueued } from '../../src/runtime/later';
import { MiniclipGameManager } from '../../src/services/MiniclipGameManager';
import { AwardsEvent } from '../../src/services/events';
import {
  AWARD_LIST,
  AWARDS_KEY,
  clearVisitAwards,
  earnAward,
  loadAwards,
  type AwardStorage,
} from '../../src/services/awards';

// AwardsManager (Phase 6, batch 4) with the local award service (docs/deviations.md DV11), which answers as the
// portal did: SUCCESS with the award for a new one (the "new award" voice), FAIL for one earned before (the "not
// given" voice). A game that saves no score earns nothing and gets the offline answer, SUCCESS without data.

/** A stand-in world: AwardsManager only dispatches its answers on it. */
function world(): { world: World; events: [string, unknown][] } {
  const d = new EventDispatcher();
  const events: [string, unknown][] = [];
  for (const type of [GameEvent.AWARD_GIVEN, GameEvent.AWARD_NOT_GIVEN]) {
    d.addEventListener(type, (e: Event) => events.push([e.type, (e as GameEvent).data]));
  }
  return { world: d as unknown as World, events };
}

function answer(type: string, data: unknown): void {
  const e = new AwardsEvent(type);
  e.data = data;
  MiniclipGameManager.services.dispatchEvent(e);
}

describe('AwardsManager', () => {
  beforeAll(() => {
    MiniclipGameManager.init(null);
    deliverQueued();
    expect(MiniclipGameManager.ready).toBe(true);
  });
  beforeEach(() => {
    clearVisitAwards();
    setScoresOff(null);
  });

  it('refuses a null world, with the original string', () => {
    expect(() => new AwardsManager(null)).toThrow('ERROR! AwardsManager constructed with null world');
  });

  it('announces a new award with its voice, and answers "not given" once it is earned, in later games too', () => {
    const { world: w, events } = world();
    const m = new AwardsManager(w);
    m.giveAward(AwardsManager.AWARD_MINIGUN_ON_MAX);
    expect(events).toEqual([[GameEvent.AWARD_GIVEN, AwardsManager.AWARD_MINIGUN_ON_MAX]]);
    expect(m.getSoundForAwardGiven(AwardsManager.AWARD_MINIGUN_ON_MAX)).toBe(
      ScrapAttackAudio.VOICE_NEW_AWARD_MINIGUN_ON_MAX,
    );
    m.giveAward(AwardsManager.AWARD_MINIGUN_ON_MAX);
    expect(events[1]).toEqual([GameEvent.AWARD_NOT_GIVEN, AwardsManager.AWARD_MINIGUN_ON_MAX]);
    m.destroy();
    // A later game: the service remembers it.
    const later = world();
    const m2 = new AwardsManager(later.world);
    m2.giveAward(AwardsManager.AWARD_MINIGUN_ON_MAX);
    expect(later.events).toEqual([[GameEvent.AWARD_NOT_GIVEN, AwardsManager.AWARD_MINIGUN_ON_MAX]]);
    expect(m2.getSoundForAwardNotGiven(AwardsManager.AWARD_MINIGUN_ON_MAX)).toBe(
      ScrapAttackAudio.VOICE_MINIGUN_ON_MAX,
    );
    // Only the four weapon awards have a "not given" sound.
    expect(m2.getSoundForAwardNotGiven(AwardsManager.AWARD_BIG_WRECKAGE)).toBe('');
    m2.destroy();
  });

  it('earns nothing in a game that saves no score (cheats, test level): the offline answer', () => {
    setScoresOff('cheats');
    const { world: w, events } = world();
    const m = new AwardsManager(w);
    m.giveAward(AwardsManager.AWARD_TRIPLE_KILL);
    expect(events).toEqual([]);
    expect(loadAwards()).toEqual({});
    m.destroy();
  });

  it('takes award ids as uint, as the original does', () => {
    const { world: w, events } = world();
    const m = new AwardsManager(w);
    m.giveAward(527.9);
    m.giveAward(AwardsManager.AWARD_BAZOOKA_ON_MAX);
    expect(events).toEqual([
      [GameEvent.AWARD_GIVEN, 527],
      [GameEvent.AWARD_NOT_GIVEN, 527],
    ]);
    expect(m.getSoundForAwardGiven(538.5)).toBe(ScrapAttackAudio.VOICE_NEW_AWARD_TRIPLE_KILL);
    m.destroy();
  });

  it('announces an award the service confirms with its id, and counts it as achieved', () => {
    const { world: w, events } = world();
    const m = new AwardsManager(w);
    answer(AwardsEvent.SUCCESS, { id: '534' });
    expect(events).toEqual([[GameEvent.AWARD_GIVEN, 534]]);
    expect(m.getSoundForAwardGiven(534)).toBe(ScrapAttackAudio.VOICE_NEW_AWARD_ROBOCITY);
    m.giveAward(AwardsManager.AWARD_ROBOCITY);
    expect(events[1]).toEqual([GameEvent.AWARD_NOT_GIVEN, AwardsManager.AWARD_ROBOCITY]);
    // FAIL and ERROR answer for the last award asked for.
    answer(AwardsEvent.FAIL, null);
    answer(AwardsEvent.ERROR, null);
    expect(events.slice(2)).toEqual([
      [GameEvent.AWARD_NOT_GIVEN, AwardsManager.AWARD_ROBOCITY],
      [GameEvent.AWARD_NOT_GIVEN, AwardsManager.AWARD_ROBOCITY],
    ]);
    m.destroy();
  });

  it('stops listening to the service when destroyed', () => {
    const { world: w, events } = world();
    const m = new AwardsManager(w);
    m.destroy();
    answer(AwardsEvent.SUCCESS, { id: 530 });
    expect(events).toEqual([]);
  });
});

/** A storage stand-in. */
function memoryStorage(): AwardStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
}

describe('the award store', () => {
  it('lists the 12 awards of AwardsManager, each once', () => {
    const ids = AWARD_LIST.map((a) => a.id).sort();
    expect(ids).toEqual([527, 528, 529, 530, 531, 532, 533, 534, 535, 536, 537, 538]);
  });

  it('keeps an award with the date earned, once', () => {
    const storage = memoryStorage();
    const when = new Date('2026-12-06T10:00:00Z');
    expect(earnAward(538, storage, when)).toBe(true);
    expect(earnAward(538, storage)).toBe(false);
    expect(loadAwards(storage)).toEqual({ '538': '2026-12-06T10:00:00.000Z' });
    expect(JSON.parse(storage.data.get(AWARDS_KEY)!)).toEqual({ '538': '2026-12-06T10:00:00.000Z' });
  });

  it('refuses ids that are not awards, and reads damaged data as none', () => {
    const storage = memoryStorage();
    expect(earnAward(999, storage)).toBe(false);
    storage.setItem(AWARDS_KEY, '{not json');
    expect(loadAwards(storage)).toEqual({});
    storage.setItem(AWARDS_KEY, JSON.stringify({ '534': 'x', '999': 'y', '535': 5 }));
    expect(loadAwards(storage)).toEqual({ '534': 'x' });
  });
});
