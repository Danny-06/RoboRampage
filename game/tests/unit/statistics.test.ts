import { beforeEach, describe, expect, it } from 'vitest';
import { implement } from '../../src/flash/as3';
import type { GameWrapper } from '../../src/game/com/miniclip/scrapattack/GameWrapper';
import { EnemyRobot } from '../../src/game/com/miniclip/scrapattack/actors/EnemyRobot';
import { BossActor } from '../../src/game/com/miniclip/scrapattack/actors/bosses/BossActor';
import { Statistics } from '../../src/game/com/miniclip/scrapattack/utils/Statistics';
import { clock } from '../../src/runtime/clock';

// Phase 6, batch 5: the session statistics the game screen sends at game over (to the portal's tracking, which the
// port drops). What they report, with the original's int and uint cuts.

class FakeEnemy {}
implement(FakeEnemy, EnemyRobot);

function boss(pose: string, aggressiveness: number): BossActor {
  const b = Object.create(BossActor.prototype) as BossActor;
  Object.defineProperty(b, 'bossConfig', { value: { aggressiveness } });
  Object.defineProperty(b, 'getPose', { value: () => pose });
  return b;
}

function game(actors: unknown[]) {
  const inventory = [0, 1, 2, 3].map((i) => ({ upgradeLevel: i + 1 }));
  const robome = {
    position: { x: 3.456, y: 20.123 },
    inventory,
    activeInventory: [...inventory],
    weapon: inventory[2],
  };
  const g = {
    playerScore: 1234.7,
    waveCount: 9,
    robome,
    terrain: { surface: { highestElevation: 12.5, surfaceNodes: [12.5, 13, 14.25] } },
    world: { actors },
  };
  return { g, robome, wrapper: g as unknown as GameWrapper };
}

function seconds(s: number): void {
  for (let i = 0; i < s * 60; i++) clock.advance();
}

describe('Statistics', () => {
  beforeEach(() => clock.reset());

  it('reports the session with the original cuts', () => {
    const { wrapper } = game([new FakeEnemy(), new FakeEnemy(), {}]);
    const stats = new Statistics(wrapper, 3);
    stats.start();
    seconds(3);
    clock.advance(); // 3.017 s of game time: rounds to 3
    const o = stats.serialize();
    expect(o).toMatchObject({
      sessionCount: 3,
      playerScore: 1234,
      waveCount: 9,
      sessionLength: 3,
      deadRoboMeX: 345,
      // int() cuts towards zero: (20 - 20.123) * 100 = -12.3 gives -12
      deadRoboMeY: -12,
      endHeight: 750,
      terrainData: '0,50,175',
      weaponLevel0: 1,
      weaponLevel3: 4,
      enemyCount: 2,
      bossLevel: 0,
      bossType: 0,
    });
    stats.finish();
  });

  it('counts the seconds with each weapon in hand, only while all four are in the inventory', () => {
    const { wrapper, robome } = game([]);
    const stats = new Statistics(wrapper);
    stats.start();
    seconds(3);
    robome.weapon = robome.inventory[0];
    seconds(2);
    robome.activeInventory.pop();
    seconds(4);
    const o = stats.serialize();
    expect([o.weaponUse0, o.weaponUse1, o.weaponUse2, o.weaponUse3]).toEqual([2, 0, 3, 0]);
    stats.finish();
    robome.activeInventory.push(robome.inventory[3]);
    seconds(2);
    expect(stats.serialize().weaponUse0).toBe(2);
  });

  it('a negative height score reports 0', () => {
    const { g, wrapper } = game([]);
    g.playerScore = -5;
    const stats = new Statistics(wrapper);
    stats.start();
    expect(stats.serialize().playerScore).toBe(0);
  });

  it('names the boss on the field from its pose, and counts it as an enemy', () => {
    for (const [pose, type] of [
      ['SawAttack', 1],
      ['BazookaAim', 2],
      ['GunFire', 3],
      ['FlameOn', 4],
      ['PoopDrop', 5],
      ['Normal', 5],
      ['Other', 0],
    ] as const) {
      const { wrapper } = game([new FakeEnemy(), boss(pose, 7)]);
      const stats = new Statistics(wrapper);
      stats.start();
      const o = stats.serialize();
      expect([pose, o.bossType, o.bossLevel, o.enemyCount]).toEqual([pose, type, 7, 2]);
    }
  });
});
