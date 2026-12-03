// The vendored box2dweb (src/vendor/box2dweb): the game's b2Settings constants, the starting values given in the
// fifth edit, and the game's two changes to Box2DFlash 2.1a (PLAN.md 4.6). Each change test fails on 2.1a's code.
import { describe, expect, it } from 'vitest';
import Box2D from '../../src/vendor/box2dweb/box2d.js';

const { b2Vec2 } = Box2D.Common.Math;
const { b2World, b2BodyDef, b2Body, b2FixtureDef } = Box2D.Dynamics;
const { b2CircleShape, b2PolygonShape } = Box2D.Collision.Shapes;

/** Library internals the type descriptions leave out. */
type Fixture = Box2D.Dynamics.b2Fixture;
interface Contact {
  GetFixtureA(): Fixture;
  GetFixtureB(): Fixture;
  [k: string]: unknown;
}
interface Factory {
  Create(a: Fixture, b: Fixture): Contact;
  Destroy(c: Contact): void;
  m_registers: { pool: Contact | null; poolCount: number }[][];
}
type Loose = Record<string, unknown>;
const internals = Box2D as unknown as {
  Collision: Loose & { b2Distance: Loose };
  Dynamics: Loose & { b2World: Loose; b2Island: new () => Loose; b2TimeStep: new () => Loose };
};

function world() {
  return new b2World(new b2Vec2(0, 0), false);
}
function fixture(
  w: Box2D.Dynamics.b2World,
  shape: Box2D.Collision.Shapes.b2Shape,
  x: number,
  dynamic = true,
) {
  const bd = new b2BodyDef();
  bd.type = dynamic ? b2Body.b2_dynamicBody : b2Body.b2_staticBody;
  bd.position.Set(x, 0);
  const fd = new b2FixtureDef();
  fd.shape = shape;
  fd.density = 1;
  return w.CreateBody(bd).CreateFixture(fd);
}
function factoryOf(w: Box2D.Dynamics.b2World): Factory {
  return (w as unknown as { m_contactManager: { m_contactFactory: Factory } }).m_contactManager
    .m_contactFactory;
}

describe('b2Settings: the constants of the game (Box2D/Common/b2Settings.as)', () => {
  const s = Box2D.Common.b2Settings as unknown as Record<string, number | string>;
  const pi = Math.PI;
  const expected: Record<string, number | string> = {
    VERSION: '2.1alpha',
    USHRT_MAX: 65535,
    b2_pi: pi,
    b2_maxManifoldPoints: 2,
    b2_aabbExtension: 0.1,
    b2_aabbMultiplier: 2,
    b2_polygonRadius: 2 * 0.005, // NaN in the unedited library (edit 4)
    b2_linearSlop: 0.005,
    b2_angularSlop: (2 / 180) * pi,
    b2_toiSlop: 8 * 0.005,
    b2_maxTOIContactsPerIsland: 32,
    b2_maxTOIJointsPerIsland: 32,
    b2_velocityThreshold: 1,
    b2_maxLinearCorrection: 0.2,
    b2_maxAngularCorrection: (8 / 180) * pi,
    b2_maxTranslation: 2,
    b2_maxTranslationSquared: 4,
    b2_maxRotation: 0.5 * pi,
    b2_maxRotationSquared: 0.5 * pi * (0.5 * pi),
    b2_contactBaumgarte: 0.2,
    b2_timeToSleep: 0.5,
    b2_linearSleepTolerance: 0.01,
    b2_angularSleepTolerance: (2 / 180) * pi,
  };
  for (const [name, value] of Object.entries(expected)) {
    it(name, () => expect(s[name]).toBe(value));
  }
  it('friction and restitution mixing', () => {
    expect(Box2D.Common.b2Settings.b2MixFriction(0.25, 0.64)).toBe(0.4);
    expect(Box2D.Common.b2Settings.b2MixRestitution(0.2, 0.7)).toBe(0.7);
  });
});

describe('starting values (the fifth edit)', () => {
  it('counters that nothing sets start at 0, not NaN', () => {
    expect(internals.Collision.b2Distance.b2_gjkCalls).toBe(0);
    expect(internals.Collision.b2Distance.b2_gjkIters).toBe(0);
    expect(internals.Collision.b2Distance.b2_gjkMaxIters).toBe(0);
  });
  it('int and Boolean fields start at 0 and false', () => {
    const island = new internals.Dynamics.b2Island();
    expect(island.m_bodyCount).toBe(0);
    expect(island.m_contactCapacity).toBe(0);
    const proxy = new (internals.Collision.b2DistanceProxy as new () => Loose)();
    expect(proxy.m_count).toBe(0);
    const input = new (internals.Collision.b2DistanceInput as new () => Loose)();
    expect(input.useRadii).toBe(false);
    const step = new internals.Dynamics.b2TimeStep();
    expect(step.velocityIterations).toBe(0);
  });
  it('a polygon shape starts with 0 vertices', () => {
    expect((new b2PolygonShape() as unknown as Loose).m_vertexCount).toBe(0);
  });
});

describe('game change 1: b2ContactFactory.Create looks under (B, A) too', () => {
  it('a new contact of two shapes of the same type gets them in the opposite order to 2.1a', () => {
    const w = world();
    const f1 = fixture(w, new b2CircleShape(1), 0);
    const f2 = fixture(w, new b2CircleShape(1), 10);
    const c = factoryOf(w).Create(f1, f2);
    expect(c.GetFixtureA()).toBe(f2); // 2.1a: f1
    expect(c.GetFixtureB()).toBe(f1);
  });

  it('a recycled contact of the same type comes back in the order asked for', () => {
    const w = world();
    const f1 = fixture(w, new b2CircleShape(1), 0);
    const f2 = fixture(w, new b2CircleShape(1), 10);
    const factory = factoryOf(w);
    const first = factory.Create(f1, f2);
    factory.Destroy(first);
    const again = factory.Create(f1, f2);
    expect(again).toBe(first);
    expect(again.GetFixtureA()).toBe(f1);
  });

  it('mixed types: a new contact as in 2.1a (polygon first), and a recycled one found under (B, A)', () => {
    const w = world();
    const box = new b2PolygonShape();
    box.SetAsBox(1, 1);
    const poly = fixture(w, box, 0);
    const circle = fixture(w, new b2CircleShape(1), 10);
    const factory = factoryOf(w);
    const c = factory.Create(circle, poly);
    expect(c.GetFixtureA()).toBe(poly);
    factory.Destroy(c); // pooled under (polygon, circle)
    const types = [circle.GetType(), poly.GetType()];
    expect(factory.m_registers[types[1]][types[0]].poolCount).toBe(1);
    const again = factory.Create(circle, poly); // 2.1a looks only under (circle, polygon) and makes a new one
    expect(again).toBe(c);
    expect(again.GetFixtureA()).toBe(poly);
    expect(factory.m_registers[types[1]][types[0]].poolCount).toBe(0);
  });
});

describe('game change 2: b2World.SolveTOI stops after 2,000 rounds', () => {
  it('a time-of-impact loop that would never end ends after 2,001 rounds', () => {
    const w = world();
    const fa = fixture(w, new b2CircleShape(1), 0);
    const fb = fixture(w, new b2CircleShape(1), 0.5);
    w.Step(1 / 60, 1, 1); // makes the contact between the two overlapping circles
    const contact = (w as unknown as { m_contactList: Loose | null }).m_contactList;
    expect(contact).not.toBeNull();
    // Every round finds the same contact at time 0.5 and runs to its end: nothing ever moves on.
    Object.assign(contact!, {
      IsSensor: () => false,
      IsEnabled: () => true,
      IsContinuous: () => true,
      IsTouching: () => true,
      ComputeTOI: () => 0.5,
      Update: () => {},
    });
    for (const f of [fa, fb]) Object.assign(f.GetBody(), { Advance: () => {} });
    let rounds = 0;
    const wl = w as unknown as { m_island: Loose; SolveTOI(step: Loose): void };
    wl.m_island.SolveTOI = () => void rounds++;
    const step = new internals.Dynamics.b2TimeStep();
    Object.assign(step, { dt: 1 / 60, inv_dt: 60, velocityIterations: 1, positionIterations: 1 });
    wl.SolveTOI(step);
    expect(rounds).toBe(2001);
  }, 5000);
});
