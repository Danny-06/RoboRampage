// com.miniclip.scrapattack.actors.bosses.states.GunAttackState
//
// The original sets `_character` before super(...): it is set in preSuper. The two reload tables are built before
// super(...) as in the original; the second is never read. The table covers aggressiveness 0 to 5, and
// RobotFactory.createBoss clamps a boss's to 1 to 5, so the lookup always finds a value.
import { preSuper } from '../../../../../../../flash/as3';
import { Point } from '../../../../../../../flash/geom/Point';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { Gun } from '../../../gadgets/Gun';
import type { EnemyRobot } from '../../EnemyRobot';
import { BossState } from './BossState';

export class GunAttackState extends BossState {
  private _gunLeft!: Gun;

  private _gunRight!: Gun;

  constructor(param1: EnemyRobot) {
    let _loc2_: number[] | null = null;
    preSuper(new.target, (self) => {
      self._character = param1;
    });
    _loc2_ = [];
    _loc2_[0] = 5;
    _loc2_[1] = 25;
    _loc2_[2] = 21;
    _loc2_[3] = 17;
    _loc2_[4] = 13;
    _loc2_[5] = 10;
    const _loc3_: number[] = [];
    _loc3_[0] = 10;
    _loc3_[1] = 6;
    _loc3_[2] = 7;
    _loc3_[3] = 8;
    _loc3_[4] = 9;
    _loc3_[5] = 10;
    super(param1, 'GunAttack', 10);
    this._gunLeft = this._owner.builder.getGun(this._owner, -1);
    this._gunRight = this._owner.builder.getGun(this._owner, 1);
    this._gunLeft.reloadTime = _loc2_[this._owner.bossConfig.aggressiveness];
    this._gunRight.reloadTime = _loc2_[this._owner.bossConfig.aggressiveness];
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.gunRetractingState;
  }

  override update(param1: number): void {
    super.update(param1);
    let _loc2_ = this.elapsed / this.duration;
    _loc2_ = (1 + Math.cos(_loc2_ * Math.PI * 2)) * 0.5;
    _loc2_ *= 0.89 + this._owner.bossConfig.aggressiveness / 100;
    this._gunLeft.angle = Math.PI * 1 - (_loc2_ * Math.PI) / 2;
    this._gunRight.angle = (_loc2_ * Math.PI) / 2;
    const _loc3_ = new Point(Math.cos(this._gunLeft.angle), Math.sin(this._gunLeft.angle));
    const _loc4_ = new Point(Math.cos(this._gunRight.angle), Math.sin(this._gunRight.angle));
    this._gunLeft.activate(this._owner.position.add(this._gunLeft.position.add(_loc3_)));
    this._gunRight.activate(this._owner.position.add(this._gunRight.position.add(_loc4_)));
    this._gunLeft.step(param1);
    this._gunRight.step(param1);
  }

  protected override navigate(param1: number): void {
    switch (this._navTargetID) {
      case BossState.NAV_LEFT:
        if (this._owner.position.x < this._owner.cage.rectangle.left + 1.5) {
          this._navTargetID = BossState.NAV_RIGHT;
        }
        break;
      case BossState.NAV_RIGHT:
        if (this._owner.position.x > this._owner.cage.rectangle.right - 1.5) {
          this._navTargetID = BossState.NAV_LEFT;
        }
        break;
      default:
        this._navTargetID = BossState.NAV_LEFT;
    }
    super.navigate(param1);
  }

  get leftGun(): Gun {
    return this._gunLeft;
  }

  get rightGun(): Gun {
    return this._gunRight;
  }
}
