import { afterEach, describe, expect, it, vi } from 'vitest';
import { Point } from '../../src/flash/geom/Point';
import type { Blimp } from '../../src/game/com/miniclip/scrapattack/actors/blimps/Blimp';
import { BlimpBuilder } from '../../src/game/com/miniclip/scrapattack/actors/blimps/BlimpBuilder';
import { BlimpNavigator } from '../../src/game/com/miniclip/scrapattack/actors/blimps/BlimpNavigator';
import { BlimpState } from '../../src/game/com/miniclip/scrapattack/actors/blimps/states/BlimpState';
import type { EnemyRobot } from '../../src/game/com/miniclip/scrapattack/actors/EnemyRobot';
import type { World } from '../../src/game/com/miniclip/box2dgame/World';
import type { RobotFactory } from '../../src/game/com/miniclip/scrapattack/utils/RobotFactory';
import Box2D from '../../src/vendor/box2dweb/box2d.js';

// Phase 6, batch 7: the blimp's steering and its target box, as the original computes them.

const { b2World, b2BodyDef, b2Body, b2FixtureDef } = Box2D.Dynamics;
const { b2Vec2 } = Box2D.Common.Math;
const { b2CircleShape } = Box2D.Collision.Shapes;

function fakeBlimp(position: Point, velocity: Point) {
  const flown: Point[] = [];
  const blimp = { position, linearVelocity: velocity, fly: (p: Point) => flown.push(p) };
  return { blimp: blimp as unknown as Blimp, flown };
}

describe('BlimpNavigator', () => {
  it('pushes towards the target less three times its speed, scaled by the navigator speed', () => {
    const { blimp, flown } = fakeBlimp(new Point(0, 0), new Point(1, 0));
    const nav = new BlimpNavigator(blimp);
    nav.targetLocation = new Point(10, 4);
    nav.update();
    expect(flown[0].x).toBeCloseTo((10 - 3) * 0.05);
    expect(flown[0].y).toBeCloseTo(4 * 0.05);
  });

  it('pushes nothing within 0.01 of the target', () => {
    const { blimp, flown } = fakeBlimp(new Point(5, 5), new Point(2, 2));
    const nav = new BlimpNavigator(blimp);
    nav.targetLocation = new Point(5.005, 5);
    nav.update();
    expect([flown[0].x, flown[0].y]).toEqual([0, 0]);
  });

  it('flies every update, and works the push out again every frequency + 1 updates (frequency cut to an int)', () => {
    for (const [frequency, every] of [
      [1, 2],
      [2.7, 3],
    ]) {
      const position = new Point(0, 0);
      const { blimp, flown } = fakeBlimp(position, new Point(0, 0));
      const nav = new BlimpNavigator(blimp, frequency);
      nav.targetLocation = new Point(10, 0);
      for (let i = 0; i < every * 3; i++) {
        position.x = i; // the blimp moves, so each new push differs
        nav.update();
      }
      expect(flown).toHaveLength(every * 3);
      const changes = flown.filter((p, i) => i === 0 || p.x !== flown[i - 1].x).length;
      expect(changes, `frequency ${frequency}`).toBe(3);
    }
  });
});

class Probe extends BlimpState {
  pick(a: number, b: number, c: number, d: number): Point {
    return this.findTargetLocation(a, b, c, d);
  }
}

describe('BlimpState.findTargetLocation', () => {
  afterEach(() => vi.restoreAllMocks());

  it('picks a point in the box the four values bound, in either order', () => {
    const s = new Probe({} as EnemyRobot);
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(s.pick(8, 5, -2, -12)).toEqual(new Point(5, -12));
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    expect(s.pick(8, 5, -2, -12)).toEqual(new Point(6.5, -7));
  });
});

describe('BlimpBuilder.getShieldFromBody', () => {
  it('returns null, as the original does: a blimp has no shield fixture', () => {
    const world = new b2World(new b2Vec2(0, 10), true);
    const def = new b2BodyDef();
    def.type = b2Body.b2_dynamicBody;
    const body = world.CreateBody(def);
    for (const r of [1, 0.5]) {
      const f = new b2FixtureDef();
      f.shape = new b2CircleShape(r);
      body.CreateFixture(f);
    }
    const builder = new BlimpBuilder({} as World, {} as RobotFactory);
    expect(builder.getShieldFromBody(body)).toBeNull();
  });
});
