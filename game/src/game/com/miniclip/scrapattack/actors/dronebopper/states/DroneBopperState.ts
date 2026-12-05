// com.miniclip.scrapattack.actors.dronebopper.states.DroneBopperState
//
// The original reads `_fsm as DroneBopperStateMachine`. DroneBopperStateMachine creates every drone state, and the
// states extend this class, so a runtime import of it here would put an `extends` inside an import cycle
// (scripts/import-cycles.mjs). The import is type-only and the cast unchecked: a state's machine is always the
// DroneBopperStateMachine that created it (init()), so the original's `as` never gives null here.
import { as, int } from '../../../../../../../flash/as3';
import { Point } from '../../../../../../../flash/geom/Point';
import { EnemyRobotState } from '../../../fsm/EnemyRobotState';
import type { EnemyRobot } from '../../EnemyRobot';
import { DroneBopperActor } from '../DroneBopperActor';
import type { DroneBopperStateMachine } from '../DroneBopperStateMachine';

export class DroneBopperState extends EnemyRobotState {
  protected _flyTarget = new Point(0, 0);

  protected _targetSpeed = new Point(0, 0);

  constructor(param1: EnemyRobot, param2 = '', param3 = -1) {
    super(param1, param2, param3);
  }

  navigate(param1: number): void {
    this.fly(this._flyTarget, 10, param1);
  }

  protected fly(param1: Point, param2: number, param3: number): void {
    param2 = param2 * param3 * 30;
    const _loc4_ = this._owner.linearVelocity;
    const _loc5_ = param1.subtract(this._owner.position);
    this._targetSpeed.x += _loc5_.x / param2;
    this._targetSpeed.y += _loc5_.y / param2;
    const _loc6_ = int(5);
    this._targetSpeed.x =
      this._targetSpeed.x > _loc6_ ? _loc6_ : this._targetSpeed.x < -_loc6_ ? -_loc6_ : this._targetSpeed.x;
    this._targetSpeed.y =
      this._targetSpeed.y > _loc6_ ? _loc6_ : this._targetSpeed.y < -_loc6_ ? -_loc6_ : this._targetSpeed.y;
    this._targetSpeed.x *= 0.96;
    this._targetSpeed.y *= 0.96;
    _loc4_.x += (this._targetSpeed.x - _loc4_.x) / 10;
    _loc4_.y += (this._targetSpeed.y - _loc4_.y) / 10;
    this._owner.setLinearVelocity(_loc4_);
  }

  protected get _owner(): DroneBopperActor {
    return as(this._character, DroneBopperActor)!;
  }

  protected get fsm(): DroneBopperStateMachine {
    return this._fsm as DroneBopperStateMachine;
  }
}
