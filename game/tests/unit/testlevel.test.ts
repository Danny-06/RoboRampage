import { describe, expect, it } from 'vitest';
import { Point } from '../../src/flash/geom/Point';
import type { RoboMe } from '../../src/game/com/miniclip/scrapattack/actors/robome/RoboMe';
import { TerrainSurface } from '../../src/game/com/miniclip/terraingame/types/TerrainSurface';
import { levelPit, pitAround } from '../../src/extras/game';

// The test level's "keep RoboMe free" (docs/test-level.md): a pit RoboMe cannot climb out of is filled to its
// lower rim. The surface has a node every 0.5 m; y grows downwards.

function world(heights: number[], x: number) {
  const surface = new TerrainSurface(heights.length * 0.5, 0.5, 0.5);
  for (const h of heights) surface.push(h);
  let shapesRebuilt = 0;
  const terrain = {
    surface,
    position: new Point(0, 0),
    offsetH: 0,
    updateShapes: () => shapesRebuilt++,
  };
  const robo = {
    terrain,
    position: new Point(x, surface.getElevationAt(x) - 0.5),
    setPosition(p: Point) {
      this.position = p;
    },
  };
  return { robo: robo as unknown as RoboMe & { position: Point }, surface, rebuilt: () => shapesRebuilt };
}

describe('the test level pit check', () => {
  it('finds no pit on flat ground or in a shallow dip', () => {
    expect(pitAround(world(Array<number>(20).fill(18), 5).robo)).toBeNull();
    const dip = [18, 18, 18, 17.5, 17, 16.5, 17, 17.5, 18, 17.5, 17, 16.5, 16, 18, 18];
    expect(pitAround(world(dip, 4).robo)).toBeNull();
  });

  it('fills a steep pit to its lower rim and lifts RoboMe onto it', () => {
    // A V six metres deep: 1 m up for every 0.5 m out, rims 3 m away.
    const v = [12, 13, 14, 15, 16, 17, 18, 17, 16, 15, 14, 13, 12.5];
    const { robo, surface, rebuilt } = world(v, 3);
    expect(pitAround(robo)).toEqual({ from: 0, to: 12, rimY: 12.5 });
    expect(levelPit(robo)).toBe(true);
    expect(rebuilt()).toBe(1);
    expect(pitAround(robo)).toBeNull();
    expect(surface.getElevationAt(3)).toBe(12.5);
    expect(robo.position.y).toBe(12);
    // Only the pit changed: the higher rim kept its height.
    expect(surface.surfaceNodes[0]).toBe(12);
  });

  it('leaves the ground alone when there is no pit', () => {
    const { robo, surface, rebuilt } = world(Array<number>(20).fill(18), 5);
    expect(levelPit(robo)).toBe(false);
    expect(rebuilt()).toBe(0);
    expect(surface.surfaceNodes.every((n) => n === 18)).toBe(true);
  });
});
