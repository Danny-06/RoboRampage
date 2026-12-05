// com.miniclip.scrapattack.actors.bosses.states.SawAttackState
//
// The original sets `_character` before super(...) and reads the boss's aggressiveness through `_owner` to work out
// the duration it passes to super(...). `_character` is set in preSuper; the duration is worked out from the
// constructor's argument, which is the object `_owner` reads (`_character as BossActor`).
import { as, preSuper } from '../../../../../../../flash/as3';
import type { Point } from '../../../../../../../flash/geom/Point';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { BossActor } from '../BossActor';
import { BossWeapons } from '../BossWeapons';
import { BossState } from './BossState';

export class SawAttackState extends BossState {
  private _fixedNavTarget!: Point | null;

  constructor(param1: EnemyRobot) {
    preSuper(new.target, (self) => {
      self._fixedNavTarget = null;
      self._character = param1;
    });
    let _loc2_ = 1 + Math.ceil(as(param1, BossActor)!.bossConfig.aggressiveness / 2);
    _loc2_ = Math.min(3, _loc2_);
    super(param1, 'SawAttack', _loc2_);
    this._navSpeed = 8 / 2;
    this._navTargetID = BossState.NAV_CHARGE_TARGET;
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.sawRetractingState;
    this._fixedNavTarget = this.getNavigationTarget(this._navTargetID);
  }

  protected override navigate(param1: number): void {
    this.fly(this._fixedNavTarget!, this._navSpeed, param1);
  }

  override exit(): void {
    this._owner.retractWeapon(BossWeapons.SAW);
    super.exit();
  }
}
