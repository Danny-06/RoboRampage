import { describe, expect, it } from 'vitest';
import { Point } from '../../src/flash/geom/Point';
import type { CharacterActor } from '../../src/game/com/miniclip/box2dgame/actors/CharacterActor';
import { BaseWeapon } from '../../src/game/com/miniclip/box2dgame/gadgets/BaseWeapon';
import { UpgradeableGun } from '../../src/game/com/miniclip/scrapattack/gadgets/UpgradeableGun';

// Phase 6, batch 10: the firing cadence every weapon shares (BaseWeapon.step) and the ammunition per level that
// every one of RoboMe's guns keeps (UpgradeableGun).

const owner = {} as CharacterActor;

class Counting extends BaseWeapon {
  shots = 0;
  protected override perform(): boolean {
    this.shots++;
    return true;
  }
}

/** Steps `n` times with the trigger held (activate before each step, as the controller does). */
function hold(w: BaseWeapon, n: number): number[] {
  const at: number[] = [];
  const c = w as Counting;
  for (let i = 0; i < n; i++) {
    const before = c.shots;
    w.activate(new Point(1, 0));
    w.step(1);
    if (c.shots > before) at.push(i);
  }
  return at;
}

describe('BaseWeapon firing', () => {
  it('an automatic weapon held down fires every reloadTime + 1 steps', () => {
    const w = new Counting(owner);
    w.automaticRepetition = true;
    w.reloadTime = 5;
    expect(hold(w, 20)).toEqual([0, 6, 12, 18]);
  });

  it('a non-automatic weapon fires once per press, and again only after a release', () => {
    const w = new Counting(owner);
    w.reloadTime = 3;
    expect(hold(w, 10)).toEqual([0]);
    for (let i = 0; i < 2; i++) w.step(1); // released
    expect(hold(w, 3)).toEqual([0]);
  });
});

/** UpgradeableGun's ammunition table, for the test. */
interface Ammo {
  _ammunitionByLevel: number[];
  decreaseAmmo(): void;
}

describe('UpgradeableGun levels and ammunition', () => {
  it('upgrades up to level 4 and refuses to go down', () => {
    const g = new UpgradeableGun(owner);
    expect(g.upgradeToLevel(2)).toBe(true);
    expect(g.upgradeLevel).toBe(2);
    expect(g.upgradeToLevel(1)).toBe(false);
    expect(g.upgradeLevel).toBe(2);
    expect(g.upgradeToLevel(9)).toBe(true);
    expect(g.upgradeLevel).toBe(4);
    expect(g.upgradeToLevel(2.7)).toBe(false);
  });

  it('levels 0 and 1 have endless ammunition; an empty level drops to the highest lower one with some', () => {
    const g = new UpgradeableGun(owner);
    const a = g as unknown as Ammo;
    a._ammunitionByLevel[2] = 2;
    a._ammunitionByLevel[4] = 1;
    g.upgradeToLevel(4);
    expect(g.ammunition).toBe(1);
    a.decreaseAmmo();
    // Level 4 is empty and level 3 never had any: down to level 2.
    expect(g.upgradeLevel).toBe(2);
    expect(g.ammunition).toBe(2);
    a.decreaseAmmo();
    a.decreaseAmmo();
    expect(g.upgradeLevel).toBe(1);
    expect(g.ammunition).toBe(-1);
    a.decreaseAmmo();
    expect(g.ammunition).toBe(-1);
  });
});
