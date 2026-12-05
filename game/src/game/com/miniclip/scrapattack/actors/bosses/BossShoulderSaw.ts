// com.miniclip.scrapattack.actors.bosses.BossShoulderSaw
//
// The original sets _pntOsc before super(...); BossSaw's constructor calls nothing overridden, and BossSaw is not
// in a preSuper family, so it is set after super(...) with the same result.
import type { Point } from '../../../../../../flash/geom/Point';
import Box2D from '../../../../../../vendor/box2dweb/box2d.js';
import type { PointOscillator } from '../../utils/PointOscillator';
import { BossSaw } from './BossSaw';

const { b2CircleShape } = Box2D.Collision.Shapes;
const { b2Vec2 } = Box2D.Common.Math;

export class BossShoulderSaw extends BossSaw {
  private _pntOsc: PointOscillator;

  constructor(param1: Box2D.Dynamics.b2Fixture, param2: number, param3: PointOscillator) {
    super(param1, param2);
    this._pntOsc = param3;
  }

  override step(param1: number): void {
    let _loc3_: Box2D.Collision.Shapes.b2CircleShape | null = null;
    this._pntOsc.step();
    const _loc2_ = this.fixture.GetShape();
    if (_loc2_ instanceof b2CircleShape) {
      _loc3_ = this.fixture.GetShape() as Box2D.Collision.Shapes.b2CircleShape;
      _loc3_.SetLocalPosition(new b2Vec2(this._pntOsc.currentPnt.x, this._pntOsc.currentPnt.y));
    }
    super.step(param1);
  }

  get currentPos(): Point {
    return this._pntOsc.currentPnt;
  }

  override get turnedOn(): boolean {
    return !this._pntOsc.currentPnt.equals(this._pntOsc.p0);
  }
}
