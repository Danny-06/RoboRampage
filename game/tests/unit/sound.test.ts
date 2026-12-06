import { afterEach, describe, expect, it, vi } from 'vitest';
import { EventDispatcher } from '../../src/flash/events/EventDispatcher';
import type { Sound } from '../../src/flash/media/Sound';
import { SoundTransform } from '../../src/flash/media/SoundTransform';
import { SoundEntity } from '../../src/game/com/miniclip/scrapattack/sound/SoundEntity';
import { SoundManager } from '../../src/game/com/miniclip/scrapattack/sound/SoundManager';
import { SoundProperties } from '../../src/game/com/miniclip/scrapattack/sound/SoundProperties';
import { CrossFadingPool } from '../../src/game/com/miniclip/scrapattack/sound/soundpools/CrossFadingPool';
import { LimitedPool } from '../../src/game/com/miniclip/scrapattack/sound/soundpools/LimitedPool';
import { RandomPool } from '../../src/game/com/miniclip/scrapattack/sound/soundpools/RandomPool';
import { SoundPool } from '../../src/game/com/miniclip/scrapattack/sound/soundpools/SoundPool';

// Phase 6, batch 11: the sound pools' rules, with stand-in sounds and channels.

class FakeChannel extends EventDispatcher {
  stopped = false;
  constructor(
    readonly name: string,
    public soundTransform: SoundTransform,
    readonly loops: number,
  ) {
    super();
  }
  stop(): void {
    this.stopped = true;
  }
}

const channels: FakeChannel[] = [];

function addSound(pool: SoundPool, name: string, volume = 1, loop = false): void {
  const sound = {
    play: (_pos: number, loops: number, t: SoundTransform) => {
      const c = new FakeChannel(name, t, loops);
      channels.push(c);
      return c;
    },
  } as unknown as Sound;
  (pool as unknown as { addSoundEntity(e: SoundEntity): void }).addSoundEntity(
    new SoundEntity(sound, new SoundProperties(name, `assets.audio.${name}`, volume, loop)),
  );
}

function playing(pool: SoundPool): string[] {
  return (pool as unknown as { _playingSounds: { soundEntity: SoundEntity }[] })._playingSounds.map(
    (p) => p.soundEntity.properties!.name!,
  );
}

afterEach(() => {
  channels.length = 0;
  vi.restoreAllMocks();
});

describe('sound pools', () => {
  it('a plain pool plays a sound as often as asked, at its volume, looping when it loops', () => {
    const pool = new SoundPool();
    addSound(pool, 'Shot', 0.5);
    addSound(pool, 'Theme', 0.8, true);
    pool.setVolume(0.5);
    pool.play('Shot');
    pool.play('Shot');
    pool.play('Theme');
    expect(playing(pool)).toEqual(['Shot', 'Shot', 'Theme']);
    expect(channels.map((c) => c.soundTransform.volume)).toEqual([0.25, 0.25, 0.4]);
    expect(channels.map((c) => c.loops)).toEqual([0, 0, 16777215]);
    pool.stop('Shot');
    expect(playing(pool)).toEqual(['Theme']);
    expect(channels.map((c) => c.stopped)).toEqual([true, true, false]);
  });

  it('a replacing pool stops the sound already playing; a leave-old pool ignores the new one', () => {
    const replace = new LimitedPool(LimitedPool.TYPE_REPLACE_OLD_SOUND);
    addSound(replace, 'Voice');
    replace.play('Voice');
    replace.play('Voice');
    expect(playing(replace)).toEqual(['Voice']);
    expect(channels.map((c) => c.stopped)).toEqual([true, false]);

    channels.length = 0;
    const leave = new LimitedPool(LimitedPool.TYPE_LEAVE_OLD_SOUND);
    addSound(leave, 'Voice');
    leave.play('Voice');
    leave.play('Voice');
    expect(channels).toHaveLength(1);
    expect(channels[0].stopped).toBe(false);
  });

  it('a random pool plays one of its sounds, whatever name it is asked for', () => {
    const pool = new RandomPool();
    for (const n of ['Ricochet01', 'Ricochet02', 'Ricochet03']) addSound(pool, n);
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    pool.play('Ricochet01');
    expect(channels.map((c) => c.name)).toEqual(['Ricochet02']);
  });

  it('a cross-fading pool stops the old theme once its fade-out reaches silence (DV12)', () => {
    const pool = new CrossFadingPool();
    addSound(pool, 'TitleTheme', 0.6, true);
    addSound(pool, 'GameTheme01', 0.6, true);
    pool.play('TitleTheme');
    pool.play('GameTheme01');
    expect(channels[0].stopped).toBe(false);
    // setVolume ends every fade at its finish: the title theme at 0, the game theme at its full volume.
    pool.setVolume(1);
    expect(channels.map((c) => [c.name, c.stopped, c.soundTransform.volume])).toEqual([
      ['TitleTheme', true, 0],
      ['GameTheme01', false, 0.6],
    ]);
    expect(playing(pool)).toEqual(['GameTheme01']);
  });

  it('a fade-out cut short by the next music change fades on, and stops once it reaches silence', () => {
    const pool = new CrossFadingPool();
    for (const n of ['TitleTheme', 'GameTheme01', 'BossFightTheme']) addSound(pool, n, 0.6, true);
    pool.play('TitleTheme');
    channels[0].soundTransform = new SoundTransform(0.3); // half-way through its fade
    pool.play('GameTheme01');
    channels[0].soundTransform = new SoundTransform(0.2);
    pool.play('BossFightTheme'); // the title theme is still listed: its fade starts again, it is not cut off
    expect(channels.map((c) => c.stopped)).toEqual([false, false, false]);
    // As in the original, restarting the title theme's fade drops it from the list play() is walking, so the next
    // one, GameTheme01, is skipped and gets no fade-out: it plays on beside the boss theme.
    expect(playing(pool)).toEqual(['GameTheme01', 'BossFightTheme']);
    pool.setVolume(1);
    expect(channels.map((c) => [c.name, c.stopped])).toEqual([
      ['TitleTheme', true],
      ['GameTheme01', false],
      ['BossFightTheme', false],
    ]);
  });

  it('a cross-fading pool plays a theme once, and starts the next one silent while the old one fades out', () => {
    const pool = new CrossFadingPool();
    addSound(pool, 'TitleTheme', 0.6, true);
    addSound(pool, 'GameTheme01', 0.6, true);
    pool.play('TitleTheme');
    pool.play('TitleTheme');
    expect(channels).toHaveLength(1);
    pool.play('GameTheme01');
    expect(channels.map((c) => c.name)).toEqual(['TitleTheme', 'GameTheme01']);
    expect(channels[1].soundTransform.volume).toBe(0);
    // The old theme is still fading out: its channel plays on until the fade ends.
    expect(channels[0].stopped).toBe(false);
  });

  it('the manager pauses every pool by turning it down, and gives the volume back', () => {
    const manager = new SoundManager();
    const pool = new SoundPool();
    addSound(pool, 'Shot');
    manager.addSoundPool(pool);
    manager.setVolume(0.7);
    pool.play('Shot');
    manager.pause(true);
    expect(channels[0].soundTransform.volume).toBe(0);
    // A volume change while paused does not reach the pools: they go back to the volume they had (as in the
    // original; the game's sound button pressed while paused is lost the same way).
    manager.setVolume(0.4);
    expect(channels[0].soundTransform.volume).toBe(0);
    manager.pause(false);
    expect(channels[0].soundTransform.volume).toBe(0.7);
  });
});
