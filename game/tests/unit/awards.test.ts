import { beforeAll, describe, expect, it } from 'vitest';
import { EventDispatcher } from '../../src/flash/events/EventDispatcher';
import type { Event } from '../../src/flash/events/Event';
import type { World } from '../../src/game/com/miniclip/box2dgame/World';
import { GameEvent } from '../../src/game/com/miniclip/box2dgame/events/GameEvent';
import { AwardsManager } from '../../src/game/com/miniclip/scrapattack/awards/AwardsManager';
import { ScrapAttackAudio } from '../../src/game/com/miniclip/scrapattack/sound/ScrapAttackAudio';
import { deliverQueued } from '../../src/runtime/later';
import { MiniclipGameManager } from '../../src/services/MiniclipGameManager';
import { AwardsEvent } from '../../src/services/events';

// Phase 6, batch 4: AwardsManager with the local award service, which answers as the game's offline stand-in did:
// SUCCESS without data, so the first request in a game plays nothing, and a repeat plays the "not given" sound.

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

  it('refuses a null world, with the original string', () => {
    expect(() => new AwardsManager(null)).toThrow('ERROR! AwardsManager constructed with null world');
  });

  it('plays nothing for a first award, and the "not given" sound for a repeat', () => {
    const { world: w, events } = world();
    const m = new AwardsManager(w);
    m.giveAward(AwardsManager.AWARD_MINIGUN_ON_MAX);
    expect(events).toEqual([]);
    m.giveAward(AwardsManager.AWARD_MINIGUN_ON_MAX);
    expect(events).toEqual([[GameEvent.AWARD_NOT_GIVEN, AwardsManager.AWARD_MINIGUN_ON_MAX]]);
    expect(m.getSoundForAwardNotGiven(AwardsManager.AWARD_MINIGUN_ON_MAX)).toBe(
      ScrapAttackAudio.VOICE_MINIGUN_ON_MAX,
    );
    // Only the four weapon awards have a "not given" sound.
    expect(m.getSoundForAwardNotGiven(AwardsManager.AWARD_BIG_WRECKAGE)).toBe('');
    m.destroy();
  });

  it('takes award ids as uint, as the original does', () => {
    const { world: w, events } = world();
    const m = new AwardsManager(w);
    m.giveAward(527.9);
    m.giveAward(AwardsManager.AWARD_BAZOOKA_ON_MAX);
    expect(events).toEqual([[GameEvent.AWARD_NOT_GIVEN, 527]]);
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
