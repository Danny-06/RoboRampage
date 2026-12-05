// com.miniclip.scrapattack.actors.insanesaw.states.InsaneSawState
//
// The original reads `_fsm as InsaneSawStateMachine`. InsaneSawStateMachine creates every InsaneSaw state, and
// the states extend this class, so a runtime import of it here would put an `extends` inside an import cycle
// (scripts/import-cycles.mjs). The import is type-only and the cast unchecked: a state's machine is always the
// InsaneSawStateMachine that created it (init()), so the original's `as` never gives null here.
import { as } from '../../../../../../../flash/as3';
import type { EnemyRobot } from '../../EnemyRobot';
import { EnemyRobotState } from '../../../fsm/EnemyRobotState';
import { InsaneSaw } from '../InsaneSaw';
import type { InsaneSawStateMachine } from '../InsaneSawStateMachine';

export class InsaneSawState extends EnemyRobotState {
  constructor(param1: EnemyRobot, param2 = '', param3 = -1) {
    super(param1, param2, param3);
  }

  protected get _owner(): InsaneSaw {
    return as(this._character, InsaneSaw)!;
  }

  protected get fsm(): InsaneSawStateMachine {
    return this._fsm as InsaneSawStateMachine;
  }
}
