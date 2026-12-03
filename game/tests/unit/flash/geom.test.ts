import { describe, expect, it } from 'vitest';
import { ColorTransform } from '../../../src/flash/geom/ColorTransform';
import { Matrix } from '../../../src/flash/geom/Matrix';
import { Point } from '../../../src/flash/geom/Point';
import { Rectangle } from '../../../src/flash/geom/Rectangle';

const close = (p: Point, x: number, y: number) => {
  expect(p.x).toBeCloseTo(x, 9);
  expect(p.y).toBeCloseTo(y, 9);
};

describe('Point', () => {
  it('adds, subtracts and clones into new points', () => {
    const a = new Point(1, 2);
    const b = new Point(3, 5);
    expect(a.add(b)).toEqual(new Point(4, 7));
    expect(b.subtract(a)).toEqual(new Point(2, 3));
    expect(a.clone()).not.toBe(a);
    expect(a).toEqual(new Point(1, 2));
  });
  it('normalizes to a length, and leaves a zero point alone', () => {
    const p = new Point(3, 4);
    expect(p.length).toBe(5);
    p.normalize(10);
    close(p, 6, 8);
    const z = new Point(0, 0);
    z.normalize(1);
    expect(z).toEqual(new Point(0, 0));
  });
  it('interpolates from the second point towards the first', () => {
    close(Point.interpolate(new Point(10, 0), new Point(0, 0), 0.25), 2.5, 0);
    close(Point.polar(2, Math.PI / 2), 0, 2);
    expect(Point.distance(new Point(0, 0), new Point(3, 4))).toBe(5);
  });
  it('defaults to 0, 0', () => {
    expect([new Point().x, new Point().y]).toEqual([0, 0]);
  });
});

describe('Rectangle', () => {
  it('moves an edge with left and top, keeping the opposite edge', () => {
    const r = new Rectangle(10, 20, 100, 50);
    r.left = 30;
    expect([r.x, r.width, r.right]).toEqual([30, 80, 110]);
    r.top = 10;
    expect([r.y, r.height, r.bottom]).toEqual([10, 60, 70]);
    r.right = 200;
    expect([r.x, r.width]).toEqual([30, 170]);
    r.bottom = 100;
    expect([r.y, r.height]).toEqual([10, 90]);
  });
  it('contains points on the top and left edge but not on the right and bottom edge', () => {
    const r = new Rectangle(0, 0, 10, 10);
    expect([r.contains(0, 0), r.contains(9.99, 5), r.contains(10, 5), r.contains(5, 10)]).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });
  it('containsRect and union treat an empty rectangle as nothing', () => {
    const r = new Rectangle(0, 0, 10, 10);
    expect(r.containsRect(new Rectangle(2, 2, 3, 3))).toBe(true);
    expect(r.containsRect(new Rectangle(2, 2, 0, 3))).toBe(false);
    expect(r.containsRect(new Rectangle(5, 5, 10, 1))).toBe(false);
    expect(r.union(new Rectangle(50, 50, 0, 0))).toEqual(r);
    expect(new Rectangle().union(r)).toEqual(r);
    expect(r.union(new Rectangle(-5, 5, 10, 20))).toEqual(new Rectangle(-5, 0, 15, 25));
  });
  it('intersects only with an overlap of some area', () => {
    const r = new Rectangle(0, 0, 10, 10);
    expect(r.intersection(new Rectangle(5, 5, 10, 10))).toEqual(new Rectangle(5, 5, 5, 5));
    expect(r.intersects(new Rectangle(10, 0, 5, 5))).toBe(false);
  });
});

describe('Matrix', () => {
  it('applies translate, scale and rotate after what is already there', () => {
    const m = new Matrix();
    m.translate(10, 0);
    m.scale(2, 2);
    close(m.transformPoint(new Point(1, 0)), 22, 0); // (1 + 10) × 2
    m.rotate(Math.PI / 2);
    close(m.transformPoint(new Point(1, 0)), 0, 22);
  });
  it('concat applies the other matrix afterwards', () => {
    const m = new Matrix(1, 0, 0, 1, 5, 0);
    const s = new Matrix(3, 0, 0, 3, 0, 0);
    m.concat(s);
    close(m.transformPoint(new Point(1, 1)), 18, 3);
  });
  it('inverts', () => {
    const m = new Matrix(2, 1, -1, 3, 7, -4);
    const i = m.clone();
    i.invert();
    close(i.transformPoint(m.transformPoint(new Point(3, 5))), 3, 5);
  });
  it('createBox equals identity, rotate, scale, translate in that order (Adobe)', () => {
    const m = new Matrix();
    m.createBox(2, 3, Math.PI / 2, 10, 20);
    const n = new Matrix();
    n.rotate(Math.PI / 2);
    n.scale(2, 3);
    n.translate(10, 20);
    for (const k of ['a', 'b', 'c', 'd', 'tx', 'ty'] as const) expect(m[k]).toBeCloseTo(n[k], 12);
    close(m.transformPoint(new Point(1, 0)), 10, 23); // rotated to (0, 1), scaled to (0, 3), moved
    close(m.deltaTransformPoint(new Point(0, 1)), -2, 0);
  });
});

describe('ColorTransform', () => {
  it('color sets the offsets and zeroes the colour multipliers, leaving alpha', () => {
    const c = new ColorTransform(0.5, 0.5, 0.5, 0.7);
    c.color = 0x336699;
    expect(c.toArray()).toEqual([0, 0, 0, 0.7, 0x33, 0x66, 0x99, 0]);
    expect(c.color).toBe(0x336699);
  });
});

describe('number helpers the score and height formatting relies on (trap 17)', () => {
  it('Math.round rounds halves up, also for negatives, as in ActionScript', () => {
    expect([Math.round(2.5), Math.round(-2.5), Math.round(-2.6), Math.round(-0.4)]).toEqual([3, -2, -3, -0]);
  });
  it('% keeps the sign of the dividend, as in ActionScript', () => {
    expect([7 % 3, -7 % 3, 7 % -3, 5.5 % 2]).toEqual([1, -1, 1, 1.5]);
  });
});
