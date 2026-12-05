// com.miniclip.scrapattack.actors.LandRobot
//
// _motionconfig is set before super(...) in the original; subclasses' createBodies read it: preSuper (trap 20).
import { preSuper } from '../../../../../flash/as3';
import Box2D from '../../../../../vendor/box2dweb/box2d.js';
import type { World } from '../../box2dgame/World';
import type { MotionConfig } from '../configs/MotionConfig';
import { BaseRobot } from './BaseRobot';

const { b2Vec2 } = Box2D.Common.Math;

export class LandRobot extends BaseRobot {
  private _motionconfig!: MotionConfig;

  private _onGroundCacheFlag!: boolean;

  private _onGround!: boolean;

  constructor(param1: World | null, param2: MotionConfig, param3: Box2D.Dynamics.b2FilterData | null = null) {
    preSuper(new.target, (self) => {
      self._onGroundCacheFlag = false;
      self._onGround = false;
      self._motionconfig = param2;
    });
    super(param1, param3);
  }

  protected override createBodies(_param1: Box2D.Dynamics.b2FilterData): void {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- the original throws a String
    throw 'You must implement this method in your subclass.';
  }

  protected walk(_param1: number): void {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- the original throws a String
    throw 'You must implement this method in you subclass.';
  }

  protected limitHorizontalSpeed(param1: number): void {
    let _loc3_ = NaN;
    if (this._bodies.length < 1) {
      return;
    }
    const _loc2_ = this._bodies[0].GetLinearVelocity();
    if (Math.abs(_loc2_.x) > param1) {
      _loc3_ = _loc2_.x;
      if (_loc3_ > 0) {
        _loc3_ = param1;
      } else {
        _loc3_ = -param1;
      }
      this._bodies[0].SetLinearVelocity(new b2Vec2(_loc3_, _loc2_.y));
    }
  }

  get motionConfig(): MotionConfig {
    return this._motionconfig;
  }

  get onGround(): boolean {
    if (!this._onGroundCacheFlag) {
      this._onGround = this.isOnGround();
      this._onGroundCacheFlag = true;
    }
    return this._onGround;
  }

  protected isOnGround(): boolean {
    return false;
  }

  override step(param1: number): void {
    super.step(param1);
    this._onGroundCacheFlag = false;
  }
}
