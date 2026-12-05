// com.miniclip.scrapattack.actors.bosses.states.NormalState
//
// The original sets _weaponsBits before super(...): it is set in preSuper.
import { preSuper, uint } from '../../../../../../../flash/as3';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { BossWeapons } from '../BossWeapons';
import { BossState } from './BossState';

export class NormalState extends BossState {
  private _weaponsBits!: number;

  constructor(param1: EnemyRobot, param2 = 0) {
    preSuper(new.target, (self) => {
      self._weaponsBits = uint(param2);
    });
    super(param1, 'Normal', 5);
  }

  override enter(param1: FiniteStateMachine): void {
    let _loc2_: BossState[] | null = null;
    let _loc3_ = 0;
    super.enter(param1);
    this.nextState = this;
    if (this._weaponsBits > 0) {
      _loc2_ = [];
      if (this._weaponsBits & BossWeapons.BAZOOKA) {
        _loc2_.push(this.fsm.bazookaDeployingState!);
      }
      if (this._weaponsBits & BossWeapons.SAW) {
        _loc2_.push(this.fsm.sawDeployingState!);
      }
      if (this._weaponsBits & BossWeapons.FLAME) {
        _loc2_.push(this.fsm.flameDeployingState!);
      }
      if (this._weaponsBits & BossWeapons.GUNS) {
        _loc2_.push(this.fsm.gunDeployingState!);
      }
      if (this._weaponsBits & BossWeapons.POOP_ENEMIES) {
        _loc2_.push(this.fsm.poopEnemiesIdleState!);
      }
      _loc3_ = uint(Math.floor(Math.random() * _loc2_.length));
      this.nextState = _loc2_[_loc3_];
    }
  }
}
