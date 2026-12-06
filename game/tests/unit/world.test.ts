import { describe, expect, it } from 'vitest';
import { Point } from '../../src/flash/geom/Point';
import { Rectangle } from '../../src/flash/geom/Rectangle';
import { World } from '../../src/game/com/miniclip/box2dgame/World';
import type { Actor } from '../../src/game/com/miniclip/box2dgame/actors/Actor';
import { BallActor } from '../../src/game/com/miniclip/box2dgame/actors/BallActor';
import type { GameEvent } from '../../src/game/com/miniclip/box2dgame/events/GameEvent';
import { BoxDefinition } from '../../src/game/com/miniclip/box2dgame/types/BoxDefinition';
import { FixtureDefinition } from '../../src/game/com/miniclip/box2dgame/types/FixtureDefinition';
import { Material } from '../../src/game/com/miniclip/box2dgame/types/Material';
import { RegularPolygonDefinition } from '../../src/game/com/miniclip/box2dgame/types/RegularPolygonDefinition';
import { PointUtils } from '../../src/game/com/miniclip/box2dgame/utils/PointUtils';

// Phase 6, batch 16: the box2dgame world's queues (adding, removing, damage) and the physics types' rules.

function worldWithLog() {
  const w = new World();
  const log: string[] = [];
  const name = new Map<Actor, string>();
  w.addEventListener('added', (e) => log.push(`added ${name.get((e as GameEvent).data as Actor)}`));
  w.addEventListener('removed', (e) => log.push(`removed ${name.get((e as GameEvent).data as Actor)}`));
  const ball = (n: string, x = 0) => {
    const b = new BallActor(w, new Point(x, 0));
    name.set(b, n);
    return b;
  };
  return { w, log, ball };
}

describe('World', () => {
  it('takes in one new actor per step, in the order they were added', () => {
    const { w, log, ball } = worldWithLog();
    const a = ball('a');
    const b = ball('b');
    w.addActor(a);
    w.addActor(b);
    w.addActor(a); // already waiting: not added twice
    expect(a.active).toBe(false); // its body waits outside the world
    w.step();
    expect([log, w.actors!.length, a.active, b.active]).toEqual([['added a'], 1, true, false]);
    w.step();
    w.step();
    expect([log, w.actors!.length]).toEqual([['added a', 'added b'], 2]);
  });

  it('a removed actor stops at once and leaves at the next step; one not yet in leaves the waiting line', () => {
    const { w, log, ball } = worldWithLog();
    const a = ball('a');
    const b = ball('b');
    w.addActor(a);
    w.step();
    w.addActor(b);
    w.removeActor(a);
    w.removeActor(b);
    expect(a.active).toBe(false);
    w.step();
    expect(log).toEqual(['added a', 'removed a', 'removed b']);
    expect(w.actors).toEqual([]);
    w.step();
    expect(log).toHaveLength(3); // b never comes in
  });

  it('applies damage after the physics step; damage dealt while damage is being dealt is lost', () => {
    const { w, ball } = worldWithLog();
    const a = ball('a');
    const b = ball('b', 5);
    w.addActor(a);
    w.addActor(b);
    w.step();
    w.step();
    const take = a.takeDamage.bind(a);
    a.takeDamage = (d: number) => {
      w.damageActor(b, 30); // queued during processing, then the queue is cleared
      return take(d);
    };
    w.damageActor(a, 40);
    expect(a.health).toBe(100);
    w.step();
    expect([a.health, b.health]).toEqual([60, 100]);
    w.step();
    expect(b.health).toBe(100);
  });

  it('an actor out of health is removed at the next step', () => {
    const { w, log, ball } = worldWithLog();
    const a = ball('a');
    w.addActor(a);
    w.step();
    w.damageActor(a, 150);
    w.step(); // damage taken: queued for removal
    expect(a.health).toBe(-50);
    w.step();
    expect(log).toEqual(['added a', 'removed a']);
    w.damageActor(a, 10); // no health left: nothing more is taken
    w.step();
    expect(a.health).toBe(-50);
  });

  it('asks for an award with an event', () => {
    const w = new World();
    const got: unknown[] = [];
    w.addEventListener('award_request', (e) => got.push((e as GameEvent).data));
    w.giveAward(538);
    expect(got).toEqual([538]);
  });
});

describe('physics types', () => {
  it('PointUtils.isValid refuses a point only when both coordinates are NaN (the original tests with ||)', () => {
    expect([
      PointUtils.isValid(new Point(1, 2)),
      PointUtils.isValid(new Point(NaN, 2)),
      PointUtils.isValid(new Point(NaN, NaN)),
    ]).toEqual([true, true, false]);
  });

  it('a Material reads "friction,restitution,density"; the definition’s material getter swaps the last two', () => {
    const m = Material.fromString('0.2,0.7,3');
    expect(String(m)).toBe('[ Material f:0.2, r:0.7, d:3 ]');
    const def = new FixtureDefinition();
    def.material = m;
    expect([def.friction, def.restitution, def.density]).toEqual([0.2, 0.7, 3]);
    // As the original (never read by the game): (friction, density, restitution) into Material(f, r, d).
    expect(String(def.material)).toBe('[ Material f:0.2, r:3, d:0.7 ]');
  });

  it('a box covers its rectangle; a regular polygon has at least 3 corners, and a broken one drops the first', () => {
    const box = new BoxDefinition(new Rectangle(1, 2, 3, 4));
    const v = (box.shape as unknown as { GetVertices(): { x: number; y: number }[] }).GetVertices();
    expect(v.map((p) => [p.x, p.y])).toEqual([
      [1, 2],
      [4, 2],
      [4, 6],
      [1, 6],
    ]);
    const tri = new RegularPolygonDefinition(new Point(0, 0), 2, 1);
    expect(tri.initialVertices!.length).toBe(3);
    const broken = new RegularPolygonDefinition(new Point(0, 0), 2, 6, null, true);
    expect(broken.initialVertices!.length).toBe(5);
    expect(broken.initialVertices![0].x).toBeCloseTo(1, 10); // the corner at 60°, not the one at 0°
  });
});
