import { describe, expect, it } from 'vitest';
import { Point } from '../../src/flash/geom/Point';
import { Rectangle } from '../../src/flash/geom/Rectangle';
import { SharedObject } from '../../src/flash/net/SharedObject';
import { BoxDefinition } from '../../src/game/com/miniclip/box2dgame/types/BoxDefinition';
import { ClassUtil } from '../../src/game/com/miniclip/scrapattack/utils/ClassUtil';
import { NumberUtils } from '../../src/game/com/miniclip/scrapattack/utils/NumberUtils';
import { PersistencyManager } from '../../src/game/com/miniclip/scrapattack/utils/PersistencyManager';
import { RobotPartFactory } from '../../src/game/com/miniclip/scrapattack/utils/RobotPartFactory';
import type { Actor } from '../../src/game/com/miniclip/box2dgame/actors/Actor';
import { AABB } from '../../src/game/com/miniclip/terraingame/types/AABB';
import { TerrainSurface } from '../../src/game/com/miniclip/terraingame/types/TerrainSurface';
import { Box2DTerrainBlender } from '../../src/game/com/miniclip/terraingame/utils/terrainblender/Box2DTerrainBlender';
import Box2D from '../../src/vendor/box2dweb/box2d.js';

// Phase 6, batch 18: the terrain surface (the junk pile's height), how debris is blended into it, and the small
// utils.

const { b2Vec2 } = Box2D.Common.Math;
const { b2World, b2BodyDef, b2FilterData } = Box2D.Dynamics;

/** A flat surface 10 m wide at height 10, nodes every 0.5 m (21 nodes), heights snapped to 0.2 m. */
function flat(): TerrainSurface {
  const s = new TerrainSurface(10, 0.5, 0.2);
  for (let x = 0; x <= 10; x += 0.5) s.addNode(x, 10);
  return s;
}

describe('TerrainSurface', () => {
  it('snaps nodes to its grid, and an added node past the end fills the gap with its height', () => {
    const s = new TerrainSurface(10, 0.5, 0.2);
    s.addNode(0, 3.03);
    s.addNode(1.1, 4); // x 1.0 (index 2): index 1 is filled with the same height
    expect(s.surfaceNodes.map((v) => +v.toFixed(6))).toEqual([3, 4, 4]);
    s.addNode(-1, 9); // left of the surface: ignored
    expect(s.surfaceNodes).toHaveLength(3);
  });

  it('interpolates between nodes, and holds the end heights past the ends', () => {
    const s = new TerrainSurface(10, 0.5, 0.5);
    s.addNode(0, 2);
    s.addNode(0.5, 4);
    expect([s.getElevationAt(0.25), s.getElevationAt(-3), s.getElevationAt(9)]).toEqual([3, 2, 4]);
  });

  it('knows its highest (smallest y) and lowest points; the polygon closes at the lowest height', () => {
    const s = flat();
    s.addNode(3, 7);
    s.addNode(6, 12);
    expect([
      s.highestElevation,
      s.highestElevationPoint!.x,
      s.lowestElevation,
      s.lowestElevationPoint!.x,
    ]).toEqual([7, 3, 12, 6]);
    const poly = s.getPolygonNodes(); // default -1: the bottom margin is never used (the original's `!m == -1`)
    expect([poly[0].y, poly[poly.length - 1].y, poly.length]).toEqual([11, 11, 23]);
  });

  it('bulldozes everything right (1) or left (-1) of a point flat to the height there', () => {
    const s = flat();
    s.addNode(1, 14);
    s.addNode(9, 6);
    s.bulldoze(5, 1);
    expect(s.surfaceNodes.slice(10)).toEqual(Array(11).fill(10));
    s.bulldoze(5, -1);
    expect(s.surfaceNodes.slice(0, 10)).toEqual(Array(10).fill(10));
  });

  it('extends left or right by repeating the end heights', () => {
    const s = flat();
    s.addNode(0, 8);
    s.extendLeft(2);
    s.extendRight(1);
    expect([s.surfaceNodes.length, s.surfaceNodes[0], s.surfaceNodes[1], s.width]).toEqual([24, 8, 8, 13]);
  });
});

describe('Box2DTerrainBlender', () => {
  function boxAt(x: number, top: number, w: number, h: number) {
    const world = new b2World(new b2Vec2(0, 8), true);
    const body = world.CreateBody(new b2BodyDef());
    const f = body.CreateFixture(new BoxDefinition(new Rectangle(x, top, w, h)));
    f.SetFilterData(new b2FilterData());
    return f;
  }

  it('raises the surface under a piece of debris to just above its top', () => {
    const s = flat();
    const box = boxAt(4, 8, 2, 2); // x 4..6, y 8..10, resting on the surface
    expect(new Box2DTerrainBlender(s).blend([box])).toBe(true);
    // Each column from x 4 to 6 rises to one grid step above the box's top (7.8). preventLongSegments then lowers
    // a step of more than 1 m by 1 m, once on a pass each way: a short ramp on each side, not a smooth slope.
    expect(s.surfaceNodes.map((v) => +v.toFixed(2)).join(' ')).toBe(
      '10 10 10 10 10 10 9 8 7.8 7.8 7.8 7.8 7.8 8 10 10 10 10 10 10 10',
    );
  });

  it('with a protected actor, refuses a blend that would bury it, and leaves the surface as it was', () => {
    const s = flat();
    const before = [...s.surfaceNodes];
    const hero = { position: new Point(5, 10) } as unknown as Actor; // standing where the box lands
    const b = new Box2DTerrainBlender(s);
    b.protect(hero);
    expect(b.blend([boxAt(4, 8, 2, 2)])).toBe(false);
    expect(s.surfaceNodes).toEqual(before);
    // Away from the debris, the blend is taken.
    const far = { position: new Point(0.5, 10) } as unknown as Actor;
    const b2 = new Box2DTerrainBlender(s);
    b2.protect(far);
    expect(b2.blend([boxAt(4, 8, 2, 2)])).toBe(true);
    expect(s.getElevationAt(5)).toBeCloseTo(7.8, 6);
  });
});

describe('AABB', () => {
  it('a union with an empty box takes the other box; two boxes combine', () => {
    const empty = new AABB();
    const a = new AABB();
    a.lowerBound.Set(0, 0);
    a.upperBound.Set(2, 1);
    empty.union(a);
    expect([empty.width, empty.height]).toEqual([2, 1]);
    const b = new AABB();
    b.lowerBound.Set(1, -1);
    b.upperBound.Set(5, 3);
    a.union(b);
    expect(String(a.toRectangle())).toBe('(x=0, y=3, w=5, h=4)');
  });
});

describe('scrapattack utils', () => {
  it('bin2uint reads a string of binary digits; anything but "0" counts as a one', () => {
    expect([NumberUtils.bin2uint('1011'), NumberUtils.bin2uint('x0'), NumberUtils.bin2uint('')]).toEqual([
      11, 2, 0,
    ]);
  });

  it('PersistencyManager counts the games played in the RoboRampage shared object', () => {
    SharedObject._resetForTests();
    const p = new PersistencyManager();
    expect(p.getPlayCount()).toBe(0);
    expect([p.incrementPlayCount(), p.incrementPlayCount()]).toEqual([1, 2]);
    expect(SharedObject.getLocal('RoboRampage').data.playCount).toBe(2);
    expect(p.setPlayCount(7.9)).toBe(7);
  });

  it('ClassUtil gives null for a class it cannot find', () => {
    expect(ClassUtil.getInstance('assets.NoSuchThing')).toBeNull();
  });

  it('a wheel with fewer than 3 sides is a circle, else a regular polygon', () => {
    const world = new b2World(new b2Vec2(0, 8), true);
    const f = new RobotPartFactory();
    const round = f.createWheel(world, 1, 0, new b2FilterData());
    const hex = f.createWheel(world, 1, 6, new b2FilterData());
    expect(round.GetFixtureList().GetShape().GetType()).toBe(Box2D.Collision.Shapes.b2Shape.e_circleShape);
    const poly = hex.GetFixtureList().GetShape() as unknown as { GetVertexCount(): number };
    expect(poly.GetVertexCount()).toBe(6);
  });
});
