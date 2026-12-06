// com.miniclip.terraingame.types.TerrainSurface
import { int, uint } from '../../../../../flash/as3';
import { Point } from '../../../../../flash/geom/Point';

export class TerrainSurface {
  private _surfaceNodes: number[];

  private _bottomMargin: number = NaN;

  private _gridH: number = NaN;

  private _gridV: number = NaN;

  private _width: number = NaN;

  private _highestElevationPoint: Point | null = null;

  private _lowestElevationPoint: Point | null = null;

  constructor(param1 = 10, param2 = 0.5, param3 = 0.5) {
    this._width = param1;
    this._gridH = param2;
    this._gridV = param3;
    this._surfaceNodes = [];
    this._bottomMargin = this._gridV;
  }

  clone(): TerrainSurface {
    const _loc1_ = new TerrainSurface(this._width, this._gridH, this._gridV);
    _loc1_.cloneNodes(this);
    return _loc1_;
  }

  push(param1: number): number {
    param1 = this.snapToVerticalGrid(param1);
    this._surfaceNodes.push(param1);
    return param1;
  }

  unshift(param1: number): number {
    param1 = this.snapToVerticalGrid(param1);
    this._surfaceNodes.unshift(param1);
    return param1;
  }

  addNode(param1: number, param2: number, _param3 = false): void {
    let _loc5_ = 0;
    let _loc6_ = 0;
    param1 = this.snapToHorizontalGrid(param1);
    param2 = this.snapToVerticalGrid(param2);
    const _loc4_ = this.getIndexFor(param1);
    if (_loc4_ < 0) {
      return;
    }
    if (_loc4_ > this._surfaceNodes.length - 1) {
      _loc5_ = int(_loc4_ - (this._surfaceNodes.length - 1));
      _loc6_ = 0;
      while (_loc6_ < _loc5_) {
        this._surfaceNodes.push(param2);
        _loc6_++;
      }
    } else {
      this._surfaceNodes[_loc4_] = param2;
    }
  }

  extendLeft(param1: number): void {
    param1 = int(param1);
    const _loc2_ = this._surfaceNodes[0];
    let _loc3_ = 0;
    while (_loc3_ < param1) {
      this.unshift(_loc2_);
      _loc3_++;
    }
    this._width += param1;
  }

  extendRight(param1: number): void {
    param1 = int(param1);
    const _loc2_ = this._surfaceNodes[this._surfaceNodes.length - 1];
    let _loc3_ = 0;
    while (_loc3_ < param1) {
      this.push(_loc2_);
      _loc3_++;
    }
    this._width += param1;
  }

  bulldoze(param1: number, param2 = 1): void {
    param2 = int(param2);
    const _loc3_ = this.getElevationAt(param1);
    const _loc4_ = this.getIndexFor(param1);
    const _loc5_ = param2 == 1 ? int(_loc4_) : 0;
    const _loc6_ = param2 == 1 ? int(this._surfaceNodes.length) : int(_loc4_);
    let _loc7_ = _loc5_;
    while (_loc7_ < _loc6_) {
      this._surfaceNodes[_loc7_] = _loc3_;
      _loc7_++;
    }
  }

  getSlopeAt(param1: number): Point {
    const _loc2_ = 0.1;
    const _loc3_ = new Point(param1 - _loc2_, this.getElevationAt(param1 - _loc2_));
    const _loc4_ = new Point(param1 + _loc2_, this.getElevationAt(param1 + _loc2_));
    const _loc5_ = _loc4_.subtract(_loc3_);
    _loc5_.normalize(1);
    return _loc5_;
  }

  getElevationAt(param1: number): number {
    let _loc3_ = 0;
    let _loc4_ = NaN;
    let _loc5_ = NaN;
    let _loc6_ = 0;
    let _loc7_ = 0;
    let _loc8_ = NaN;
    let _loc9_ = NaN;
    let _loc10_ = NaN;
    if (param1 < 0) {
      param1 = 0;
    }
    if (param1 > (this._surfaceNodes.length - 1) * this._gridH) {
      param1 = (this._surfaceNodes.length - 1) * this._gridH;
    }
    let _loc2_ = 0;
    if (param1 == this.snapToHorizontalGrid(param1)) {
      _loc3_ = this.getIndexFor(param1);
      _loc2_ = this.nodeAt(_loc3_);
    } else {
      _loc4_ = Math.floor(param1 / this._gridH) * this._gridH;
      _loc5_ = Math.ceil(param1 / this._gridH) * this._gridH;
      _loc6_ = this.getIndexFor(_loc4_);
      _loc7_ = this.getIndexFor(_loc5_);
      _loc8_ = this.nodeAt(_loc6_);
      _loc9_ = this.nodeAt(_loc7_);
      _loc10_ = (param1 - _loc4_) / (_loc5_ - _loc4_);
      _loc2_ = _loc8_ + (_loc9_ - _loc8_) * _loc10_;
    }
    return _loc2_;
  }

  /**
   * A Vector.<Number> read out of range throws RangeError in Flash; on an empty surface the original's index is -1.
   * Kept as Flash behaves (trap 6).
   */
  private nodeAt(param1: number): number {
    if (param1 < 0 || param1 >= this._surfaceNodes.length) {
      throw new RangeError(`Error #1125: The index ${param1} is out of range ${this._surfaceNodes.length}.`);
    }
    return this._surfaceNodes[param1];
  }

  getNodesBetween(_param1: number, _param2: number): Point[] {
    return [];
  }

  snapToHorizontalGrid(param1: number): number {
    return Math.round(param1 / this._gridH) * this._gridH;
  }

  snapToVerticalGrid(param1: number): number {
    return Math.round(param1 / this._gridV) * this._gridV;
  }

  cloneNodes(param1: TerrainSurface): void {
    this._surfaceNodes = [];
    const _loc2_ = uint(param1.surfaceNodes.length);
    let _loc3_ = 0;
    while (_loc3_ < _loc2_) {
      this._surfaceNodes.push(param1.surfaceNodes[_loc3_]);
      _loc3_++;
    }
  }

  private getIndexFor(param1: number): number {
    return int(Math.round(param1 / this._gridH));
  }

  // Unused in the original, kept with the class.
  private sortNodesRule(param1: Point, param2: Point): number {
    if (param1.x < param2.x) {
      return 1;
    }
    return -1;
  }

  private get _lowestElevation(): number {
    let _loc4_ = NaN;
    let _loc1_ = -1000000;
    const _loc2_ = uint(this._surfaceNodes.length);
    let _loc3_ = 0;
    while (_loc3_ < _loc2_) {
      _loc4_ = this._surfaceNodes[_loc3_];
      if (_loc4_ > _loc1_) {
        _loc1_ = _loc4_;
        this._lowestElevationPoint = new Point(_loc3_ * this._gridH, _loc4_);
      }
      _loc3_++;
    }
    return _loc1_;
  }

  private get _highestElevation(): number {
    let _loc5_ = NaN;
    let _loc2_ = 1000000;
    const _loc3_ = uint(this._surfaceNodes.length);
    let _loc4_ = 0;
    while (_loc4_ < _loc3_) {
      _loc5_ = this._surfaceNodes[_loc4_];
      if (_loc5_ < _loc2_) {
        _loc2_ = _loc5_;
        this._highestElevationPoint = new Point(_loc4_ * this._gridH, _loc5_);
      }
      _loc4_++;
    }
    return _loc2_;
  }

  get surfaceNodes(): number[] {
    return this._surfaceNodes;
  }

  getPolygonNodes(param1 = -1): Point[] {
    // As the original: `!param1 == -1` is `(!param1) == -1`, always false, so the margin is never applied.
    if (Number(!param1) == -1) {
      param1 = this._bottomMargin;
    }
    const _loc2_: Point[] = [];
    const _loc3_ = uint(this._surfaceNodes.length);
    let _loc4_ = 0;
    while (_loc4_ < _loc3_) {
      _loc2_.push(new Point(_loc4_ * this._gridH, this._surfaceNodes[_loc4_]));
      _loc4_++;
    }
    const _loc5_ = this._lowestElevation + param1;
    const _loc6_ = 0;
    const _loc7_ = (this._surfaceNodes.length - 1) * this._gridH;
    const _loc8_ = new Point(_loc6_, _loc5_);
    // Unused in the original.
    void new Point((_loc6_ + _loc7_) / 2, _loc5_);
    const _loc10_ = new Point(_loc7_, _loc5_);
    _loc2_.unshift(_loc8_);
    _loc2_.push(_loc10_);
    return _loc2_;
  }

  get gridH(): number {
    return this._gridH;
  }

  get gridV(): number {
    return this._gridV;
  }

  get lowestElevation(): number {
    return this._lowestElevation;
  }

  get highestElevation(): number {
    return this._highestElevation;
  }

  get highestElevationPoint(): Point | null {
    return this._highestElevationPoint;
  }

  get width(): number {
    return this._width;
  }

  get lowestElevationPoint(): Point | null {
    return this._lowestElevationPoint;
  }

  toString(): string {
    return this._surfaceNodes.join(',');
  }
}
