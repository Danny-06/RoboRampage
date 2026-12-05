// com.miniclip.scrapattack.actors.bosses.states.PoopEnemiesAttackState
//
// The original sets `_character` before super(...): it is set in preSuper. The hatch stops colliding while the
// state lasts; on exit it collides again and the boss drops an InsaneSaw (65 %) or a CrazyGun.
import { int, preSuper, uint } from '../../../../../../../flash/as3';
import { Point } from '../../../../../../../flash/geom/Point';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { BossState } from './BossState';

export class PoopEnemiesAttackState extends BossState {
  private _hatchMaskBits!: number;

  constructor(param1: EnemyRobot) {
    preSuper(new.target, (self) => {
      self._hatchMaskBits = 0;
      self._character = param1;
    });
    super(param1, 'PoopEnemiesAttack', 2);
    this._navSpeed = 4;
    this._navTargetID = BossState.NAV_ABOVE_TARGET;
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState = this.fsm.poopEnemiesRetractingState;
    const _loc2_ = this._owner.hatchFixture.GetFilterData();
    this._hatchMaskBits = uint(_loc2_.maskBits);
    _loc2_.maskBits = 0;
    this._owner.hatchFixture.SetFilterData(_loc2_);
  }

  override exit(): void {
    const _loc1_ = this._owner.hatchFixture.GetFilterData();
    _loc1_.maskBits = this._hatchMaskBits;
    this._owner.hatchFixture.SetFilterData(_loc1_);
    this.attack();
    super.exit();
  }

  private attack(): void {
    if (Math.random() < 0.65) {
      this.addInsaneSaw();
    } else {
      this.addCrazyGun();
    }
  }

  private addInsaneSaw(): void {
    const _loc1_ = int(this._owner.target!.position.x <= this._owner.position.x ? -1 : 1);
    const _loc2_ = this._owner.robotFactory.createInsaneSaw(this._owner.terrain!, _loc1_, 5, null);
    _loc2_.target = this._owner.target;
    _loc2_.setPosition(this._owner.position.add(new Point(0, 4)));
    this._owner.world.addActor(_loc2_);
  }

  private addCrazyGun(): void {
    const _loc1_ = this._owner.robotFactory.createCrazyGun(this._owner.terrain!, this._owner.cage, 5, null);
    _loc1_.target = this._owner.target;
    _loc1_.setPosition(this._owner.position.add(new Point(0, 4)));
    this._owner.world.addActor(_loc1_);
  }
}
