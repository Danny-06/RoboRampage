import { afterEach, describe, expect, it, vi } from 'vitest';
import { CrazyGunConfig } from '../../src/game/com/miniclip/scrapattack/actors/crazygun/CrazyGunConfig';
import { SawConfig } from '../../src/game/com/miniclip/scrapattack/actors/insanesaw/SawConfig';

// Phase 6, batch 6: the enemies' configs take their level as an int (trap 1), as the original's do.

describe('enemy configs', () => {
  afterEach(() => vi.restoreAllMocks());

  it('SawConfig adds its whole level to both thresholds', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5); // the random spread is then exactly 1
    const c = new SawConfig(2.7);
    expect(c.aggressiveness).toBe(2);
    expect(c.followingThreshold).toBe(10);
    expect(c.chargingThreshold).toBe(6);
    expect(c.sawDamage).toBe(1);
  });

  it('SawConfig spreads its thresholds by up to 10% either way', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const low = new SawConfig(0);
    expect([low.followingThreshold, low.chargingThreshold]).toEqual([8 * 0.9, 4 * 0.9]);
  });

  it('CrazyGunConfig keeps a whole level, and spreads its distances by up to 5% either way', () => {
    vi.spyOn(Math, 'random').mockReturnValue(1);
    const c = new CrazyGunConfig(3.9);
    expect(c.aggressiveness).toBe(3);
    expect(c.criticalDistance).toBeCloseTo(4 * 1.05);
    expect(c.retreatDistance).toBeCloseTo(6 * 1.05);
    expect(c.shootingDistance).toBeCloseTo(8 * 1.05);
    expect(c.granadeDistance).toBeCloseTo(9 * 1.05);
  });
});
