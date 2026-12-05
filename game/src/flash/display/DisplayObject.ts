// flash.display.DisplayObject on PixiJS (docs/decisions.md D2).
//
// The Flash display tree is our own: every display object owns a PixiJS Container (`view`) and keeps it in step.
// Flash's units are kept (trap 9): x and y are stored in twentieths of a pixel (twips), rotation is in degrees,
// scaleX, scaleY and rotation are stored apart from the matrix, as Flash does, so a value set is the value read.
import { Container, Matrix as PixiMatrix, type Filter } from 'pixi.js';
import { Event } from '../events/Event';
import { EventDispatcher } from '../events/EventDispatcher';
import { ColorTransform } from '../geom/ColorTransform';
import { Matrix } from '../geom/Matrix';
import { Point } from '../geom/Point';
import { Rectangle } from '../geom/Rectangle';
import { Transform } from '../geom/Transform';
import type { BitmapFilter } from '../filters/BitmapFilter';
import { blendNameFromFlash, colorTransformFilter } from '../../runtime/render/effects';
import { setFlashMask } from './flashMask';
import type { DisplayObjectContainer } from './DisplayObjectContainer';
import type { Stage } from './Stage';

let instanceCount = 0;

/** Flash keeps positions as 32-bit twips; a value it cannot convert (NaN, infinite, too large) becomes −2³¹. */
export function toTwips(v: number): number {
  const t = v * 20;
  if (!Number.isFinite(t) || t >= 2 ** 31 || t <= -(2 ** 31)) return -(2 ** 31);
  return Math.trunc(t);
}

const DEG = Math.PI / 180;

export class DisplayObject extends EventDispatcher {
  /** The PixiJS object that draws this one. @internal */
  readonly view: Container;
  /** @internal */
  _parent: DisplayObjectContainer | null = null;
  /** @internal */
  _stageRef: Stage | null = null;
  /** Depth in the parent's timeline, or the order it was added in by code. @internal */
  _displayDepth = 0;
  /** Set when code changed the transform: the timeline stops moving this object (as in Flash). @internal */
  _scriptedTransform = false;
  /** The clip depth of a timeline mask layer, or 0. @internal */
  _clipDepth = 0;
  /** The timeline's filter list last applied (to skip rebuilding the same filters). @internal */
  _timelineFilters: unknown = undefined;
  name: string;
  cacheAsBitmap = false;

  private _xTwips = 0;
  private _yTwips = 0;
  private _scaleX = 1;
  private _scaleY = 1;
  /** Angle of the x axis, radians. */
  private _rotX = 0;
  /** Angle of the y axis minus 90°, radians (differs from _rotX when skewed or flipped). */
  private _rotY = 0;
  private _cx = new ColorTransform();
  private _filters: BitmapFilter[] = [];
  private _blendMode = 'normal';
  private _mask: DisplayObject | null = null;

  constructor(view?: Container) {
    super();
    this.view = view ?? new Container();
    this.name = `instance${++instanceCount}`;
  }

  // --- tree -----------------------------------------------------------------------------------------------------

  get parent(): DisplayObjectContainer | null {
    return this._parent;
  }
  get stage(): Stage | null {
    return this._stageRef;
  }
  /** The top of the tree this object is in. */
  get root(): DisplayObject {
    return this._parent ? this._parent.root : this;
  }

  /** @internal */
  override eventParent(): EventDispatcher | null {
    return this._parent;
  }

  /** Called when the object joins or leaves a stage, for it and everything below it. @internal */
  _setStage(stage: Stage | null): void {
    if (stage === this._stageRef) return;
    const leaving = this._stageRef !== null;
    if (leaving && stage === null) {
      this.dispatchEvent(new Event(Event.REMOVED_FROM_STAGE));
      this._stageRef = null;
      this._forEachChild((c) => c._setStage(null));
    } else if (stage) {
      this._stageRef = stage;
      this.dispatchEvent(new Event(Event.ADDED_TO_STAGE));
      this._forEachChild((c) => c._setStage(stage));
    }
  }

  /** @internal */
  _forEachChild(_fn: (c: DisplayObject) => void): void {}

  // --- transform ------------------------------------------------------------------------------------------------

  get x(): number {
    return this._xTwips / 20;
  }
  set x(v: number) {
    this._xTwips = toTwips(v);
    this._scripted();
  }
  get y(): number {
    return this._yTwips / 20;
  }
  set y(v: number) {
    this._yTwips = toTwips(v);
    this._scripted();
  }
  get scaleX(): number {
    return this._scaleX;
  }
  set scaleX(v: number) {
    this._scaleX = v;
    this._scripted();
  }
  get scaleY(): number {
    return this._scaleY;
  }
  set scaleY(v: number) {
    this._scaleY = v;
    this._scripted();
  }
  /** Degrees, from −180 to 180. */
  get rotation(): number {
    let d = this._rotX / DEG;
    d = ((((d + 180) % 360) + 360) % 360) - 180;
    return d === -180 ? 180 : d;
  }
  set rotation(v: number) {
    const r = (((v % 360) + 360) % 360) * DEG;
    this._rotY += r - this._rotX;
    this._rotX = r;
    this._scripted();
  }

  get alpha(): number {
    return this._cx.alphaMultiplier;
  }
  set alpha(v: number) {
    this._cx.alphaMultiplier = v;
    this._applyColor();
  }
  get visible(): boolean {
    return this.view.visible;
  }
  set visible(v: boolean) {
    this.view.visible = v;
  }

  get transform(): Transform {
    return new Transform(this);
  }

  /** The local matrix (a copy). @internal */
  _getMatrix(): Matrix {
    return new Matrix(
      this._scaleX * Math.cos(this._rotX),
      this._scaleX * Math.sin(this._rotX),
      -this._scaleY * Math.sin(this._rotY),
      this._scaleY * Math.cos(this._rotY),
      this._xTwips / 20,
      this._yTwips / 20,
    );
  }

  /** Sets the local matrix, as `transform.matrix = m` does, or as the timeline does when `scripted` is false. @internal */
  _setMatrix(m: Matrix, scripted: boolean): void {
    this._xTwips = toTwips(m.tx);
    this._yTwips = toTwips(m.ty);
    this._scaleX = Math.sqrt(m.a * m.a + m.b * m.b);
    this._scaleY = Math.sqrt(m.c * m.c + m.d * m.d);
    this._rotX = Math.atan2(m.b, m.a);
    this._rotY = Math.atan2(-m.c, m.d);
    if (scripted) this._scripted();
    else this._pushMatrix();
  }

  private _scripted(): void {
    this._scriptedTransform = true;
    this._pushMatrix();
  }

  private _pushMatrix(): void {
    const m = this._getMatrix();
    this.view.setFromMatrix(new PixiMatrix(m.a, m.b, m.c, m.d, m.tx, m.ty));
  }

  /** The colour transform (a copy). @internal */
  _getColorTransform(): ColorTransform {
    return this._cx.clone();
  }
  /** @internal */
  _setColorTransform(cx: ColorTransform, scripted: boolean): void {
    this._cx = cx.clone();
    if (scripted) this._scriptedTransform = true;
    this._applyColor();
  }

  /** The matrix from this object's space to the stage's (or the top of its tree). */
  _concatenatedMatrix(): Matrix {
    const m = this._getMatrix();
    for (let p = this._parent; p; p = p._parent) m.concat(p._getMatrix());
    return m;
  }

  // --- effects --------------------------------------------------------------------------------------------------

  get filters(): BitmapFilter[] {
    return this._filters.map((f) => f.clone());
  }
  set filters(list: BitmapFilter[] | null) {
    this._filters = (list ?? []).map((f) => f.clone());
    this._pixiFilters = this._filters.map((f) => f._pixiFilter());
    this._applyFilters();
  }
  get blendMode(): string {
    return this._blendMode;
  }
  set blendMode(v: string) {
    this.view.blendMode = blendNameFromFlash(v);
    this._blendMode = v;
  }
  get mask(): DisplayObject | null {
    return this._mask;
  }
  set mask(m: DisplayObject | null) {
    this._mask = m;
    setFlashMask(this.view, m ? m.view : null);
  }

  private _colorFilter: Filter | null = null;
  private _pixiFilters: Filter[] = [];
  private _applyColor(): void {
    this._colorFilter = colorTransformFilter(this.view, this._cx);
    this._applyFilters();
  }
  private _applyFilters(): void {
    const list: Filter[] = [];
    if (this._colorFilter) list.push(this._colorFilter);
    list.push(...this._pixiFilters);
    this.view.filters = list.length ? list : null;
  }

  /**
   * Runs `fn` with this object drawn as BitmapData.draw draws a source: Adobe's reference says the source is drawn
   * without its own matrix, colour transform and blend mode (the matrix is the caller's). Visibility is also left
   * out and the filters kept: assumptions, not documented. @internal
   */
  _asDrawSource<T>(fn: () => T): T {
    const v = this.view;
    const saved = {
      alpha: v.alpha,
      tint: v.tint,
      blend: v.blendMode,
      visible: v.visible,
      filters: v.filters,
    };
    v.alpha = 1;
    v.tint = 0xffffff;
    v.blendMode = 'normal';
    v.visible = true;
    v.filters = this._pixiFilters.length ? this._pixiFilters : null;
    try {
      return fn();
    } finally {
      v.alpha = saved.alpha;
      v.tint = saved.tint;
      v.blendMode = saved.blend;
      v.visible = saved.visible;
      v.filters = saved.filters ? [...saved.filters] : null;
    }
  }

  // --- size and coordinates -------------------------------------------------------------------------------------

  /** What this object itself draws, in its own coordinates (children not included), or null. @internal */
  _ownBounds(): Rectangle | null {
    return null;
  }

  /** Bounds of what this object and its children draw, in the space given by `toSpace` (local → that space). */
  _boundsIn(toSpace: Matrix): Rectangle {
    let r = new Rectangle();
    const own = this._ownBounds();
    if (own && !own.isEmpty()) r = transformRect(own, toSpace);
    this._forEachChild((c) => {
      if (c._clipDepth > 0) return; // a mask layer is not drawn
      const m = c._getMatrix();
      m.concat(toSpace);
      r = r.union(c._boundsIn(m));
    });
    return r;
  }

  /** Bounds in the coordinate space of `target` (Flash: masks and strokes aside). */
  getBounds(target: DisplayObject | null): Rectangle {
    const m = this._concatenatedMatrix();
    if (target) {
      const inv = target._concatenatedMatrix();
      inv.invert();
      m.concat(inv);
    }
    return this._boundsIn(m);
  }
  getRect(target: DisplayObject | null): Rectangle {
    return this.getBounds(target);
  }

  get width(): number {
    return this._parentBounds().width;
  }
  set width(v: number) {
    const w = this.width;
    if (w > 0) this.scaleX = (this._scaleX * v) / w;
  }
  get height(): number {
    return this._parentBounds().height;
  }
  set height(v: number) {
    const h = this.height;
    if (h > 0) this.scaleY = (this._scaleY * v) / h;
  }
  private _parentBounds(): Rectangle {
    return this._boundsIn(this._getMatrix());
  }

  localToGlobal(p: Point): Point {
    return this._concatenatedMatrix().transformPoint(p);
  }
  globalToLocal(p: Point): Point {
    const m = this._concatenatedMatrix();
    m.invert();
    return m.transformPoint(p);
  }

  get mouseX(): number {
    return this.globalToLocal(this._stageMouse()).x;
  }
  get mouseY(): number {
    return this.globalToLocal(this._stageMouse()).y;
  }
  private _stageMouse(): Point {
    const s = this._stageRef;
    return s ? new Point(s._mouseX, s._mouseY) : new Point();
  }

  /** True when the stage point (x, y) is over what this object draws (by bounds, see _hitLocal). */
  hitTestPoint(x: number, y: number, shapeFlag = false): boolean {
    if (!shapeFlag) return this.getBounds(this.root).contains(x, y);
    return this._hit(this.globalToLocal(new Point(x, y)));
  }
  hitTestObject(o: DisplayObject): boolean {
    return this.getBounds(this.root).intersects(o.getBounds(o.root));
  }

  /** Whether a local point is over this object's own drawing or its children's. @internal */
  _hit(local: Point): boolean {
    if (!this.view.visible) return false;
    if (this._hitOwn(local)) return true;
    let hit = false;
    this._forEachChild((c) => {
      if (hit || c._clipDepth > 0) return;
      const m = c._getMatrix();
      m.invert();
      if (c._hit(m.transformPoint(local))) hit = true;
    });
    return hit;
  }
  /** @internal */
  _hitOwn(local: Point): boolean {
    const b = this._ownBounds();
    return !!b && b.contains(local.x, local.y);
  }
}

/** The bounding box of a rectangle after a matrix. */
export function transformRect(r: Rectangle, m: Matrix): Rectangle {
  const pts = [
    m.transformPoint(new Point(r.x, r.y)),
    m.transformPoint(new Point(r.right, r.y)),
    m.transformPoint(new Point(r.x, r.bottom)),
    m.transformPoint(new Point(r.right, r.bottom)),
  ];
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  return new Rectangle(x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0);
}
