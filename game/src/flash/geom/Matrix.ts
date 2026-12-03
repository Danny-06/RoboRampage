// flash.geom.Matrix: maps (x, y) to (a·x + c·y + tx, b·x + d·y + ty). translate, scale, rotate and concat apply
// their transformation after the current one, as in Flash.
import { Point } from './Point';

export class Matrix {
  a: number;
  b: number;
  c: number;
  d: number;
  tx: number;
  ty: number;
  constructor(a = 1, b = 0, c = 0, d = 1, tx = 0, ty = 0) {
    this.a = a;
    this.b = b;
    this.c = c;
    this.d = d;
    this.tx = tx;
    this.ty = ty;
  }
  clone(): Matrix {
    return new Matrix(this.a, this.b, this.c, this.d, this.tx, this.ty);
  }
  copyFrom(m: Matrix): void {
    this.setTo(m.a, m.b, m.c, m.d, m.tx, m.ty);
  }
  setTo(a: number, b: number, c: number, d: number, tx: number, ty: number): void {
    this.a = a;
    this.b = b;
    this.c = c;
    this.d = d;
    this.tx = tx;
    this.ty = ty;
  }
  identity(): void {
    this.setTo(1, 0, 0, 1, 0, 0);
  }
  translate(dx: number, dy: number): void {
    this.tx += dx;
    this.ty += dy;
  }
  scale(sx: number, sy: number): void {
    this.a *= sx;
    this.b *= sy;
    this.c *= sx;
    this.d *= sy;
    this.tx *= sx;
    this.ty *= sy;
  }
  rotate(angle: number): void {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    this.setTo(
      this.a * cos - this.b * sin,
      this.a * sin + this.b * cos,
      this.c * cos - this.d * sin,
      this.c * sin + this.d * cos,
      this.tx * cos - this.ty * sin,
      this.tx * sin + this.ty * cos,
    );
  }
  /** This matrix followed by `m`. */
  concat(m: Matrix): void {
    this.setTo(
      this.a * m.a + this.b * m.c,
      this.a * m.b + this.b * m.d,
      this.c * m.a + this.d * m.c,
      this.c * m.b + this.d * m.d,
      this.tx * m.a + this.ty * m.c + m.tx,
      this.tx * m.b + this.ty * m.d + m.ty,
    );
  }
  invert(): void {
    const det = this.a * this.d - this.b * this.c;
    if (det === 0) {
      // No inverse. Not used by the game (API census); this choice is not checked against Flash.
      this.setTo(0, 0, 0, 0, -this.tx, -this.ty);
      return;
    }
    const { a, b, c, d, tx, ty } = this;
    this.setTo(d / det, -b / det, -c / det, a / det, (c * ty - d * tx) / det, (b * tx - a * ty) / det);
  }
  createBox(scaleX: number, scaleY: number, rotation = 0, tx = 0, ty = 0): void {
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    this.setTo(scaleX * cos, scaleY * sin, -scaleX * sin, scaleY * cos, tx, ty);
  }
  transformPoint(p: Point): Point {
    return new Point(this.a * p.x + this.c * p.y + this.tx, this.b * p.x + this.d * p.y + this.ty);
  }
  deltaTransformPoint(p: Point): Point {
    return new Point(this.a * p.x + this.c * p.y, this.b * p.x + this.d * p.y);
  }
  toString(): string {
    return `(a=${this.a}, b=${this.b}, c=${this.c}, d=${this.d}, tx=${this.tx}, ty=${this.ty})`;
  }
}
