// com.miniclip.terraingame.types.AABB
import { Rectangle } from '../../../../../flash/geom/Rectangle';
import Box2D from '../../../../../vendor/box2dweb/box2d.js';

const { b2AABB } = Box2D.Collision;

/** box2dweb's b2AABB builds itself in one step (no second initialiser), so a plain super() is enough. */
export class AABB extends b2AABB {
  constructor(param1: Box2D.Collision.b2AABB | null = null) {
    super();
    if (param1) {
      this.lowerBound = param1.lowerBound.Copy();
      this.upperBound = param1.upperBound.Copy();
    }
  }

  fromRectangle(param1: Rectangle): void {
    this.upperBound.x = param1.left;
    this.upperBound.y = param1.top;
    this.lowerBound.x = param1.right;
    this.lowerBound.y = param1.bottom;
  }

  union(param1: AABB): AABB {
    let _loc4_: Box2D.Collision.b2AABB;
    const _loc2_ = this.width != 0 && this.height != 0;
    const _loc3_ = param1.width != 0 && param1.height != 0;
    if (_loc2_ && _loc3_) {
      _loc4_ = b2AABB.Combine(this, param1);
      this.upperBound.x = _loc4_.upperBound.x;
      this.upperBound.y = _loc4_.upperBound.y;
      this.lowerBound.x = _loc4_.lowerBound.x;
      this.lowerBound.y = _loc4_.lowerBound.y;
    } else if (!_loc2_ && _loc3_) {
      this.lowerBound = param1.lowerBound.Copy();
      this.upperBound = param1.upperBound.Copy();
    }
    return this;
  }

  get width(): number {
    return this.upperBound.x - this.lowerBound.x;
  }

  get height(): number {
    return this.upperBound.y - this.lowerBound.y;
  }

  override toString(): string {
    return '[AABB ' + String(this.toRectangle()) + ']';
  }

  toRectangle(): Rectangle {
    return new Rectangle(
      this.lowerBound.x,
      this.upperBound.y,
      this.upperBound.x - this.lowerBound.x,
      this.upperBound.y - this.lowerBound.y,
    );
  }
}
