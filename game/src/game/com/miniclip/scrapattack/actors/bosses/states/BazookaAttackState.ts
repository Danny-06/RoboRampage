// com.miniclip.scrapattack.actors.bosses.states.BazookaAttackState
//
// The original sets `_character` before super(...) and passes a duration it reads from a table by the boss's
// aggressiveness, through `_owner`. `_character` and the field initialisers are set in preSuper; the duration is
// read through the constructor's argument, which is the object `_owner` reads (`_character as BossActor`).
// `_elapsed` clashes with Transition's private field of the same name (trap 23): it is
// `bazookaAttackState_elapsed`. `_cageCenter` is set and never read, as in the original.
import { as, preSuper, uint } from '../../../../../../../flash/as3';
import { Point } from '../../../../../../../flash/geom/Point';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { Gun } from '../../../gadgets/Gun';
import type { EnemyRobot } from '../../EnemyRobot';
import { BossActor } from '../BossActor';
import { BossState } from './BossState';

export class BazookaAttackState extends BossState {
  private _gun!: Gun;

  private _gunLeft!: Gun;

  private _gunRight!: Gun;

  private _cageCenter!: number;

  private _gunCyclePos!: number;

  private bazookaAttackState_elapsed!: number;

  private _gunAutoRepetitionInterval!: number;

  constructor(param1: EnemyRobot) {
    let _loc2_: number[] | null = null;
    preSuper(new.target, (self) => {
      self._cageCenter = NaN;
      self._gunCyclePos = 0;
      self.bazookaAttackState_elapsed = 0;
      self._gunAutoRepetitionInterval = 0.8;
      self._character = param1;
    });
    _loc2_ = [];
    _loc2_[0] = 2;
    _loc2_[1] = 2;
    _loc2_[2] = 1.7;
    _loc2_[3] = 1.4;
    _loc2_[4] = 1.2;
    _loc2_[5] = 1;
    const _loc3_: number[] = [];
    _loc3_[0] = 28;
    _loc3_[1] = 12;
    _loc3_[2] = 16;
    _loc3_[3] = 20;
    _loc3_[4] = 24;
    _loc3_[5] = 28;
    super(param1, 'BazookaAttack', _loc3_[as(param1, BossActor)!.bossConfig.aggressiveness]);
    this._navTargetID = BossState.NAV_ABOVE_TARGET;
    this._navSpeed = 5 / 4;
    this._navElevation = -14;
    this._gun = this._owner.builder.getBazooka(this._owner);
    this._gunLeft = this._owner.builder.getBazooka(this._owner);
    this._gunRight = this._owner.builder.getBazooka(this._owner);
    this._gunLeft.length = this._gun.length * 0.8;
    this._gunRight.length = this._gun.length * 0.8;
    this._gunAutoRepetitionInterval = _loc2_[this._owner.bossConfig.aggressiveness];
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.bazookaRetractingState;
    const _loc2_ = this._owner.cage.rectangle;
    this._cageCenter = _loc2_.left + _loc2_.width * 0.5;
    this._gunCyclePos = 1;
  }

  override update(param1: number): void {
    super.update(param1);
    this._gun.step(param1);
    this._gunLeft.step(param1);
    this._gunRight.step(param1);
    this.attack();
    this.bazookaAttackState_elapsed += param1;
  }

  private attack(): void {
    let _loc1_ = NaN;
    let _loc2_ = NaN;
    let _loc3_: Point | null = null;
    let _loc4_: Point | null = null;
    let _loc5_ = NaN;
    let _loc6_ = NaN;
    let _loc7_ = NaN;
    let _loc8_: Point | null = null;
    const target = this._owner.target!;
    if (target.position.y >= this._owner.position.y + 3) {
      _loc1_ = target.position.x - this._owner.position.x;
      _loc2_ = target.position.y - this._owner.position.y - this._gun.position.y + target.centerOffset.y;
      _loc3_ = new Point(_loc1_, _loc2_);
      this._gun.angle = Math.atan2(_loc3_.y, _loc3_.x);
      if (this.bazookaAttackState_elapsed > this._gunAutoRepetitionInterval) {
        this.bazookaAttackState_elapsed = 0;
        _loc4_ = this._owner.position.add(this._gun.position.add(_loc3_));
        _loc5_ = this._gun.angle - Math.PI / 2;
        _loc6_ = Math.sin(_loc5_);
        _loc7_ = Math.cos(_loc5_);
        _loc8_ = new Point(_loc7_, _loc6_);
        _loc8_.normalize(1.2);
        switch (this._gunCyclePos) {
          case 0:
            this._gunLeft.position = this._gun.position.add(_loc8_);
            this._gunLeft.activate(_loc4_.add(_loc8_));
            this._gunCyclePos = uint(1);
            break;
          case 1:
            this._gun.activate(_loc4_);
            this._gunCyclePos = uint(2);
            break;
          case 2:
            this._gunRight.position = this._gun.position.subtract(_loc8_);
            this._gunRight.activate(_loc4_.subtract(_loc8_));
            this._gunCyclePos = uint(3);
            break;
          case 3:
            this._gun.activate(_loc4_);
            this._gunCyclePos = uint(0);
        }
      }
    }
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

  get gun(): Gun {
    return this._gun;
  }
}
