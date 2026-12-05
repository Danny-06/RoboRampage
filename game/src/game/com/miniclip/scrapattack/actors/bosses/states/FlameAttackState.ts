// com.miniclip.scrapattack.actors.bosses.states.FlameAttackState
//
// The original sets `_attackDuration` (its initialiser, 10) and `_character` before super(...), and passes
// `_attackDuration` to super(...): both are set in preSuper and the duration is passed as 10. `_elapsed` clashes
// with Transition's private field of the same name (trap 23): it is `flameAttackState_elapsed`. exit() does not
// call super.exit(), as in the original.
import { preSuper } from '../../../../../../../flash/as3';
import { Point } from '../../../../../../../flash/geom/Point';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { Gun } from '../../../gadgets/Gun';
import { ScrapAttackAudio } from '../../../sound/ScrapAttackAudio';
import type { EnemyRobot } from '../../EnemyRobot';
import type { BossFlamethrower } from '../BossFlamethrower';
import { BossState } from './BossState';

export class FlameAttackState extends BossState {
  private _gunLeft!: BossFlamethrower;

  private _gunRight!: BossFlamethrower;

  private flameAttackState_elapsed!: number;

  private _sound!: string;

  private _attackDuration!: number;

  constructor(param1: EnemyRobot) {
    preSuper(new.target, (self) => {
      self.flameAttackState_elapsed = NaN;
      self._attackDuration = 10;
      self._character = param1;
    });
    super(param1, 'FlameAttack', 10);
    this._gunLeft = this._owner.builder.getFlamethrower(this._owner);
    this._gunRight = this._owner.builder.getFlamethrower(this._owner);
    this._sound = ScrapAttackAudio.FLAMETHROWER_01;
  }

  override enter(param1: FiniteStateMachine): void {
    this._navTargetID = BossState.NAV_CHARGE_TARGET_MODERATE;
    this._gunRight.angle = this._gunLeft.angle = Math.PI / 2;
    super.enter(param1);
    this.nextState = this.fsm.flameRetractingState;
    this.flameAttackState_elapsed = 0;
    this._owner.world.requestSoundEffect(this._sound);
  }

  override exit(): void {
    this._owner.world.requestSoundEffectStop(this._sound);
  }

  override update(param1: number): void {
    let _loc2_ = NaN;
    let _loc3_ = NaN;
    let _loc4_ = NaN;
    let _loc5_: Point | null = null;
    let _loc6_: Point | null = null;
    let _loc7_ = NaN;
    let _loc8_ = NaN;
    super.update(param1);
    if (this._owner.target != null) {
      this._gunLeft.target = this._owner.target.position.clone();
      this._gunRight.target = this._owner.target.position.clone();
      if (this.flameAttackState_elapsed <= this._attackDuration * 0.1) {
        this._navTargetID = BossState.NAV_CHARGE_TARGET_MODERATE;
        _loc2_ = 0;
      } else if (this.flameAttackState_elapsed <= this._attackDuration * 0.45) {
        this._navTargetID = BossState.NAV_CHARGE_TARGET_MODERATE;
        _loc2_ = _loc8_ =
          (this.flameAttackState_elapsed - this._attackDuration * 0.1) / (this._attackDuration * 0.35);
      } else if (this.flameAttackState_elapsed <= this._attackDuration * 0.55) {
        this._navTargetID = BossState.NAV_CHARGE_TARGET_MODERATE;
        _loc2_ = 1;
      } else if (this.flameAttackState_elapsed <= this._attackDuration * 0.9) {
        this._navTargetID = BossState.NAV_ABOVE_TARGET;
        _loc8_ =
          (this.flameAttackState_elapsed - this._attackDuration * 0.55) / (this._attackDuration * 0.35);
        _loc2_ = 1 - _loc8_;
      } else {
        this._navTargetID = BossState.NAV_ABOVE_TARGET;
        _loc2_ = 0;
      }
      _loc3_ = Math.sin(_loc2_) * 10;
      _loc4_ = Math.abs(Math.cos(_loc2_)) * 10 - 4;
      _loc5_ = new Point(-_loc3_, _loc4_);
      _loc6_ = new Point(_loc3_, _loc4_);
      _loc7_ = Math.atan2(_loc5_.y, _loc5_.x);
      this._gunLeft.angle = _loc7_ - 0.05;
      this._gunRight.angle = Math.atan2(_loc6_.y, _loc6_.x);
      this._gunLeft.activate(
        this._owner.position.add(this._gunLeft.position.add(_loc5_.add(new Point(-0.5, -0.5)))),
      );
      this._gunRight.activate(this._owner.position.add(this._gunRight.position.add(_loc6_)));
      this._gunLeft.step(param1);
      this._gunRight.step(param1);
    }
    this.flameAttackState_elapsed += param1;
  }

  get gunLeft(): Gun {
    return this._gunLeft;
  }

  get gunRight(): Gun {
    return this._gunRight;
  }
}
