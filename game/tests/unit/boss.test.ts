import { describe, expect, it } from 'vitest';
import { Point } from '../../src/flash/geom/Point';
import { Rectangle } from '../../src/flash/geom/Rectangle';
import { BossActor } from '../../src/game/com/miniclip/scrapattack/actors/bosses/BossActor';
import { BossState } from '../../src/game/com/miniclip/scrapattack/actors/bosses/states/BossState';
import type { EnemyRobot } from '../../src/game/com/miniclip/scrapattack/actors/EnemyRobot';
import { BazookaRetractingState } from '../../src/game/com/miniclip/scrapattack/actors/bosses/states/BazookaRetractingState';
import { BazookaIdleState } from '../../src/game/com/miniclip/scrapattack/actors/bosses/states/BazookaIdleState';
import { SawIdleState } from '../../src/game/com/miniclip/scrapattack/actors/bosses/states/SawIdleState';
import { PointOscillator } from '../../src/game/com/miniclip/scrapattack/utils/PointOscillator';
import { Pulse } from '../../src/game/com/miniclip/scrapattack/utils/Pulse';

// The states' constructors only store the owner, so any object will do here.
const owner = {} as EnemyRobot;

describe('boss state navigation defaults (trap 20)', () => {
  it('a state that sets nothing reads the constants Flash stores with the fields', () => {
    const s = new BazookaIdleState(owner);
    expect(s.navTargetID).toBe('center');
  });

  it('values set before super(...) are not undone by the base class', () => {
    const s = new BazookaRetractingState(owner);
    expect(s.navTargetID).toBe('above_target');
    expect((s as unknown as { _navSpeed: number })._navSpeed).toBe(5);
  });

  it('values set after super(...) win as usual', () => {
    const s = new SawIdleState(owner);
    expect(s.navTargetID).toBe('hover_target');
    expect((s as unknown as { _navElevation: number })._navElevation).toBe(-15);
    expect((new BazookaIdleState(owner) as unknown as { _navElevation: number })._navElevation).toBe(-12);
  });
});

describe('shoulder saw oscillation', () => {
  it('rests, slides out, holds and slides back over 140 steps', () => {
    const p = new Pulse(0, 1, 60, 70, 130, 140);
    expect(p.getValue(0)).toBe(0);
    expect(p.getValue(60)).toBe(0);
    expect(p.getValue(65)).toBeCloseTo(0.5);
    expect(p.getValue(100)).toBe(1);
    expect(p.getValue(135)).toBeCloseTo(0.5);
    expect(p.getValue(140)).toBe(0);
    expect(p.getValue(205)).toBeCloseTo(0.5);
  });

  it('moves a point between its two ends', () => {
    const o = new PointOscillator(new Point(2, 0), new Point(4, -1), new Pulse(0, 1, 0, 1, 2, 3));
    o.step(); // iterator 0
    expect(o.currentPnt.equals(new Point(2, 0))).toBe(true);
    o.step(); // iterator 1
    expect(o.currentPnt.equals(new Point(4, -1))).toBe(true);
  });
});

// Phase 6, batch 8: where each navigation mode sends the boss (y grows downwards; "ground" is the highest terrain).
class NavProbe extends BossState {
  target(id: string): Point {
    return this.getNavigationTarget(id);
  }
}

function bossAt(boss: Point, target: Point, groundY: number): BossActor {
  const b = Object.create(BossActor.prototype) as BossActor;
  Object.defineProperty(b, 'position', { get: () => boss.clone() });
  Object.defineProperty(b, 'target', { get: () => ({ position: target.clone() }) });
  Object.defineProperty(b, 'terrain', {
    get: () => ({ position: new Point(0, 0), surface: { highestElevation: groundY } }),
  });
  Object.defineProperty(b, 'cage', { get: () => ({ rectangle: new Rectangle(10, -50, 40, 100) }) });
  return b;
}

describe('boss navigation targets', () => {
  const nav = (boss: Point, target: Point, groundY: number, id: string) =>
    new NavProbe(bossAt(boss, target, groundY)).target(id);

  it('hovers 12 above the target, but never lower than 12 above the ground', () => {
    expect(nav(new Point(0, 0), new Point(20, 30), 25, 'hover_target')).toEqual(new Point(20, 18));
    expect(nav(new Point(0, 0), new Point(20, 10), 25, 'hover_target')).toEqual(new Point(20, 13));
  });

  it('centre: the cage middle at hover height; left and right: past the walls, at the target height alone', () => {
    expect(nav(new Point(0, 0), new Point(20, 10), 25, 'center')).toEqual(new Point(30, 13));
    // The original works out the higher of the two heights, then uses the first anyway.
    expect(nav(new Point(0, 0), new Point(20, 10), 25, 'left')).toEqual(new Point(8, -2));
    expect(nav(new Point(0, 0), new Point(20, 10), 25, 'right')).toEqual(new Point(52, -2));
  });

  it('charges at ground height, or down to the target when it is below the boss', () => {
    expect(nav(new Point(0, 20), new Point(15, 10), 25, 'charge_target')).toEqual(new Point(15, 13));
    expect(nav(new Point(0, 0), new Point(15, 10), 25, 'charge_target')).toEqual(new Point(15, 10));
    expect(nav(new Point(0, 0), new Point(15, 10), 25, 'charge_target_moderate')).toEqual(new Point(30, 0));
  });

  it('above the target: from above, 12 over it; from below, the hover height', () => {
    expect(nav(new Point(0, 0), new Point(15, 30), 25, 'above_target')).toEqual(new Point(30, 18));
    expect(nav(new Point(0, 40), new Point(15, 30), 25, 'above_target')).toEqual(new Point(30, 18));
    expect(nav(new Point(0, 40), new Point(15, 10), 25, 'above_target')).toEqual(new Point(30, 13));
  });
});
