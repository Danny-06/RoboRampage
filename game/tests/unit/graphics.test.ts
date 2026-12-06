import { describe, expect, it } from 'vitest';
import { Graphics } from '../../src/flash/display/Graphics';

// drawRoundRect and drawCircle, added for the page's additions drawn in the game (src/ui).

describe('Graphics shapes for the in-game additions', () => {
  it('drawRoundRect covers its rectangle, and a zero corner draws a plain rectangle', () => {
    const g = new Graphics();
    g.beginFill(0xff0000);
    g.drawRoundRect(10, 20, 100, 40, 16);
    g.endFill();
    const b = g._bounds()!;
    expect([b.x, b.y, b.width, b.height].map((v) => Math.round(v * 1000) / 1000)).toEqual([10, 20, 100, 40]);

    const flat = new Graphics();
    flat.beginFill(0);
    flat.drawRoundRect(0, 0, 30, 10, 0);
    flat.endFill();
    const f = flat._bounds()!;
    expect([f.x, f.y, f.width, f.height]).toEqual([0, 0, 30, 10]);
  });

  it('drawRoundRect keeps its corners inside a small rectangle', () => {
    const g = new Graphics();
    g.beginFill(0);
    g.drawRoundRect(0, 0, 20, 10, 100);
    g.endFill();
    const b = g._bounds()!;
    expect(b.width).toBeCloseTo(20);
    expect(b.height).toBeCloseTo(10);
  });

  it('drawCircle covers its circle', () => {
    const g = new Graphics();
    g.beginFill(0);
    g.drawCircle(50, 40, 7);
    g.endFill();
    const b = g._bounds()!;
    expect(b.x).toBeCloseTo(43, 0);
    expect(b.y).toBeCloseTo(33, 0);
    expect(b.width).toBeCloseTo(14, 0);
    expect(b.height).toBeCloseTo(14, 0);
  });
});
