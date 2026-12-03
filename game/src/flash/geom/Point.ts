// flash.geom.Point
export class Point {
  x: number;
  y: number;
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }
  get length(): number {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }
  add(v: Point): Point {
    return new Point(this.x + v.x, this.y + v.y);
  }
  subtract(v: Point): Point {
    return new Point(this.x - v.x, this.y - v.y);
  }
  clone(): Point {
    return new Point(this.x, this.y);
  }
  copyFrom(p: Point): void {
    this.x = p.x;
    this.y = p.y;
  }
  equals(p: Point): boolean {
    return this.x === p.x && this.y === p.y;
  }
  /** Scales to the given length. A zero-length point stays as it is (as Ruffle and OpenFL do; not documented). */
  normalize(thickness: number): void {
    const len = this.length;
    if (len > 0) {
      const f = thickness / len;
      this.x *= f;
      this.y *= f;
    }
  }
  offset(dx: number, dy: number): void {
    this.x += dx;
    this.y += dy;
  }
  setTo(x: number, y: number): void {
    this.x = x;
    this.y = y;
  }
  toString(): string {
    return `(x=${this.x}, y=${this.y})`;
  }
  static distance(a: Point, b: Point): number {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
  /** The point `f` of the way from `b` to `a` (f = 1 gives a, f = 0 gives b), as in Flash. */
  static interpolate(a: Point, b: Point, f: number): Point {
    return new Point(b.x + f * (a.x - b.x), b.y + f * (a.y - b.y));
  }
  static polar(len: number, angle: number): Point {
    return new Point(len * Math.cos(angle), len * Math.sin(angle));
  }
}
