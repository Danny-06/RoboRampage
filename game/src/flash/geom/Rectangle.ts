// flash.geom.Rectangle. Setting left or top moves that edge and keeps the opposite edge; right and bottom change
// the size.
import { Point } from './Point';

export class Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
  constructor(x = 0, y = 0, width = 0, height = 0) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  get left(): number {
    return this.x;
  }
  set left(v: number) {
    this.width -= v - this.x;
    this.x = v;
  }
  get right(): number {
    return this.x + this.width;
  }
  set right(v: number) {
    this.width = v - this.x;
  }
  get top(): number {
    return this.y;
  }
  set top(v: number) {
    this.height -= v - this.y;
    this.y = v;
  }
  get bottom(): number {
    return this.y + this.height;
  }
  set bottom(v: number) {
    this.height = v - this.y;
  }
  get topLeft(): Point {
    return new Point(this.x, this.y);
  }
  set topLeft(p: Point) {
    this.left = p.x;
    this.top = p.y;
  }
  get bottomRight(): Point {
    return new Point(this.right, this.bottom);
  }
  set bottomRight(p: Point) {
    this.right = p.x;
    this.bottom = p.y;
  }
  get size(): Point {
    return new Point(this.width, this.height);
  }
  set size(p: Point) {
    this.width = p.x;
    this.height = p.y;
  }

  clone(): Rectangle {
    return new Rectangle(this.x, this.y, this.width, this.height);
  }
  copyFrom(r: Rectangle): void {
    this.setTo(r.x, r.y, r.width, r.height);
  }
  setTo(x: number, y: number, width: number, height: number): void {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }
  setEmpty(): void {
    this.setTo(0, 0, 0, 0);
  }
  isEmpty(): boolean {
    return this.width <= 0 || this.height <= 0;
  }
  equals(r: Rectangle): boolean {
    return r.x === this.x && r.y === this.y && r.width === this.width && r.height === this.height;
  }
  contains(x: number, y: number): boolean {
    return x >= this.x && y >= this.y && x < this.right && y < this.bottom;
  }
  containsPoint(p: Point): boolean {
    return this.contains(p.x, p.y);
  }
  /** True when `r` lies inside this one. An empty `r` is never contained (as in Flash). */
  containsRect(r: Rectangle): boolean {
    if (r.isEmpty()) return false;
    return r.x >= this.x && r.y >= this.y && r.right <= this.right && r.bottom <= this.bottom;
  }
  intersects(r: Rectangle): boolean {
    return !this.intersection(r).isEmpty();
  }
  intersection(r: Rectangle): Rectangle {
    const x0 = Math.max(this.x, r.x);
    const y0 = Math.max(this.y, r.y);
    const x1 = Math.min(this.right, r.right);
    const y1 = Math.min(this.bottom, r.bottom);
    if (x1 <= x0 || y1 <= y0) return new Rectangle();
    return new Rectangle(x0, y0, x1 - x0, y1 - y0);
  }
  /** The smallest rectangle holding both. An empty rectangle adds nothing (as in Flash). */
  union(r: Rectangle): Rectangle {
    if (this.isEmpty()) return r.clone();
    if (r.isEmpty()) return this.clone();
    const x0 = Math.min(this.x, r.x);
    const y0 = Math.min(this.y, r.y);
    return new Rectangle(x0, y0, Math.max(this.right, r.right) - x0, Math.max(this.bottom, r.bottom) - y0);
  }
  inflate(dx: number, dy: number): void {
    this.x -= dx;
    this.y -= dy;
    this.width += 2 * dx;
    this.height += 2 * dy;
  }
  offset(dx: number, dy: number): void {
    this.x += dx;
    this.y += dy;
  }
  offsetPoint(p: Point): void {
    this.offset(p.x, p.y);
  }
  toString(): string {
    return `(x=${this.x}, y=${this.y}, w=${this.width}, h=${this.height})`;
  }
}
