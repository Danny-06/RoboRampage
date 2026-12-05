// com.miniclip.box2dgame.rendering.RendererCamera
import { Point } from '../../../../../flash/geom/Point';
import { Rectangle } from '../../../../../flash/geom/Rectangle';

export class RendererCamera {
  private _width: number = NaN;

  private _heigth: number = NaN;

  private _zoom = 1;

  private _position: Point;

  private _targetWindow: Rectangle | null;

  private _renderScale: number = NaN;

  inertia = 1;

  constructor(param1: number, param2: number, param3: number, param4 = 1) {
    this._width = param1;
    this._heigth = param2;
    this._renderScale = param3;
    this._zoom = param4;
    this._position = new Point(0, 0);
    this._targetWindow = new Rectangle(0, 0, 2, 2);
  }

  update(): void {
    this.followWindow();
  }

  private followWindow(): void {
    if (!this._targetWindow) {
      return;
    }
    let _loc1_ = this.getTargetWindowInPixels();
    const _loc2_ = this.aabb;
    this.adjustZoomToWindow(_loc1_, _loc2_);
    _loc1_ = this.getWindowRectPx();
    this.adjustPositionToWindow(_loc1_, _loc2_);
  }

  private adjustZoomToWindow(param1: Rectangle, param2: Rectangle): void {
    const _loc3_ = param2.width / param1.width;
    const _loc4_ = param2.height / param1.height;
    const _loc5_ = Math.min(_loc3_, _loc4_);
    const _loc6_ = _loc5_ < 1 ? _loc5_ : this._zoom;
    this._zoom += (_loc6_ - this._zoom) / this.inertia;
  }

  private adjustPositionToWindow(param1: Rectangle, param2: Rectangle): void {
    const _loc3_ = new Point(0, 0);
    if (param1.left < param2.left) {
      _loc3_.x += param1.left - param2.left;
    }
    if (param1.right > param2.right) {
      _loc3_.x += param1.right - param2.right;
    }
    if (param1.top < param2.top) {
      _loc3_.y += param1.top - param2.top;
    }
    if (param1.bottom > param2.bottom) {
      _loc3_.y += param1.bottom - param2.bottom;
    }
    const _loc4_ = new Point(0, 0);
    _loc4_.x = _loc3_.x / this.inertia;
    _loc4_.y = _loc3_.y / this.inertia;
    if (_loc4_.x < 1 && _loc4_.x > -1) {
      _loc4_.x = _loc3_.x;
    }
    if (_loc4_.y < 1 && _loc4_.y > -1) {
      _loc4_.y = _loc3_.y;
    }
    this._position.x += _loc4_.x;
    this._position.y += _loc4_.y;
  }

  private getTargetWindowInPixels(): Rectangle {
    const _loc1_ = this._targetWindow!.clone();
    _loc1_.x *= this._renderScale;
    _loc1_.y *= this._renderScale;
    _loc1_.width *= this._renderScale;
    _loc1_.height *= this._renderScale;
    return _loc1_;
  }

  private getWindowRectPx(): Rectangle {
    const _loc1_ = this._targetWindow!.clone();
    _loc1_.x = _loc1_.x * this._renderScale * this.zoom;
    _loc1_.y = _loc1_.y * this._renderScale * this.zoom;
    _loc1_.width = _loc1_.width * this._renderScale * this.zoom;
    _loc1_.height = _loc1_.height * this._renderScale * this.zoom;
    return _loc1_;
  }

  private get aabb(): Rectangle {
    const _loc1_ = new Rectangle();
    _loc1_.x = this._position.x;
    _loc1_.y = this._position.y;
    _loc1_.width = this._width;
    _loc1_.height = this._heigth;
    return _loc1_;
  }

  get position(): Point {
    return this._position;
  }

  get zoom(): number {
    return this._zoom;
  }

  get targetWindow(): Rectangle | null {
    return this._targetWindow;
  }

  get width(): number {
    return this._width;
  }

  get heigth(): number {
    return this._heigth;
  }

  get renderScale(): number {
    return this._renderScale;
  }
}
