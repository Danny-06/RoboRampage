import { describe, expect, it } from 'vitest';
import { Point } from '../../src/flash/geom/Point';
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
