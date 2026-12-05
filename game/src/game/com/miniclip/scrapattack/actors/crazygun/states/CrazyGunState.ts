// com.miniclip.scrapattack.actors.crazygun.states.CrazyGunState
//
// The original reads `_fsm as CrazyGunStateMachine`. CrazyGunStateMachine creates every CrazyGun state, and the
// states extend this class, so a runtime import of it here would put an `extends` inside an import cycle
// (scripts/import-cycles.mjs). The import is type-only and the cast unchecked: a state's machine is always the
// CrazyGunStateMachine that created it (init()), so the original's `as` never gives null here.
import { as } from '../../../../../../../flash/as3';
import { EnemyRobotState } from '../../../fsm/EnemyRobotState';
import type { EnemyRobot } from '../../EnemyRobot';
import { CrazyGun } from '../CrazyGun';
import type { CrazyGunStateMachine } from '../CrazyGunStateMachine';

export class CrazyGunState extends EnemyRobotState {
  protected _distanceToTarget = NaN;

  protected _orientedToTarget = false;

  constructor(param1: EnemyRobot, param2 = '', param3 = -1) {
    super(param1, param2, param3);
  }

  override update(param1: number): void {
    super.update(param1);
    if (!this._owner.target) {
      return;
    }
    this.updateTargetInfo();
    this.applyTargetRules();
  }

  protected applyTargetRules(): void {}

  private updateTargetInfo(): void {
    const _loc1_ = this._owner.target!.position.x - this._owner.position.x;
    this._orientedToTarget = this._owner.orientation / _loc1_ > 0;
    this._distanceToTarget = Math.abs(_loc1_);
  }

  protected get _owner(): CrazyGun {
    return as(this._character, CrazyGun)!;
  }

  protected get fsm(): CrazyGunStateMachine {
    return this._fsm as CrazyGunStateMachine;
  }
}
