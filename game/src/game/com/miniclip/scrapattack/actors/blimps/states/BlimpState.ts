// com.miniclip.scrapattack.actors.blimps.states.BlimpState
//
// The original reads `_fsm as BlimpStateMachine`. BlimpStateMachine creates every blimp state, and the states
// extend this class, so a runtime import of it here would put an `extends` inside an import cycle
// (scripts/import-cycles.mjs). The import is type-only and the cast unchecked: a state's machine is always the
// BlimpStateMachine that created it (init()), so the original's `as` never gives null here.
import { as } from '../../../../../../../flash/as3';
import { Point } from '../../../../../../../flash/geom/Point';
import { Rectangle } from '../../../../../../../flash/geom/Rectangle';
import { EnemyRobotState } from '../../../fsm/EnemyRobotState';
import type { EnemyRobot } from '../../EnemyRobot';
import { Blimp } from '../Blimp';
import type { BlimpStateMachine } from '../BlimpStateMachine';

export class BlimpState extends EnemyRobotState {
  constructor(param1: EnemyRobot, param2 = '', param3 = -1) {
    super(param1, param2, param3);
  }

  protected findTargetLocation(param1: number, param2: number, param3: number, param4: number): Point {
    const _loc5_ = new Point();
    const _loc6_ = new Rectangle();
    _loc6_.left = Math.min(param1, param2);
    _loc6_.right = Math.max(param1, param2);
    _loc6_.top = Math.min(param3, param4);
    _loc6_.bottom = Math.max(param3, param4);
    _loc5_.x = _loc6_.left + _loc6_.width * Math.random();
    _loc5_.y = _loc6_.top + _loc6_.height * Math.random();
    return _loc5_;
  }

  protected get _owner(): Blimp {
    return as(this._character, Blimp)!;
  }

  protected get fsm(): BlimpStateMachine {
    return this._fsm as BlimpStateMachine;
  }
}
