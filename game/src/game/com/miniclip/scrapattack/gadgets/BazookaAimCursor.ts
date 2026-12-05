// com.miniclip.scrapattack.gadgets.BazookaAimCursor
import { uint } from '../../../../../flash/as3';
import type { Point } from '../../../../../flash/geom/Point';
import { BaseActor } from '../../box2dgame/actors/BaseActor';
import type { World } from '../../box2dgame/World';
import type { RocketFollowingMouse } from './RocketFollowingMouse';

export class BazookaAimCursor extends BaseActor {
  private _target: Point | null = null;

  private _reloadTimePercent = 100;

  private _currentRocket: RocketFollowingMouse | null = null;

  constructor(param1: World) {
    super(param1, null);
    this.symbolID = 'BazookaAim';
    this._kinematicsIsCached = true;
  }

  override step(_param1: number): void {
    this._kinematicsIsCached = true;
  }

  get target(): Point | null {
    return this._target;
  }

  set target(param1: Point | null) {
    this._target = param1;
    this._kinematics.position = this._target!;
  }

  get currentRocket(): RocketFollowingMouse | null {
    return this._currentRocket;
  }

  set currentRocket(param1: RocketFollowingMouse | null) {
    this._currentRocket = param1;
  }

  get reloadTimePercent(): number {
    return this._reloadTimePercent;
  }

  set reloadTimePercent(param1: number) {
    this._reloadTimePercent = uint(param1);
  }
}
