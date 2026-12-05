// com.miniclip.scrapattack.actors.bosses.states.PoopEnemiesIdleState
//
// `x is EnemyRobot` is an interface test (isA). The count includes the boss itself, as in the original.
import { isA, uint } from '../../../../../../../flash/as3';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import { EnemyRobot } from '../../EnemyRobot';
import { BossState } from './BossState';

export class PoopEnemiesIdleState extends BossState {
  constructor(param1: EnemyRobot) {
    super(param1, 'Normal', 1);
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.nextState =
      this.countEnemiesInWorld() <= this._owner.bossConfig.aggressiveness - 1
        ? this.fsm.poopEnemiesAttackState
        : this.fsm.normalState;
  }

  private countEnemiesInWorld(): number {
    let _loc1_ = 0;
    let _loc2_ = 0;
    const actors = this._owner.world.actors!;
    while (_loc2_ < actors.length) {
      if (isA(actors[_loc2_], EnemyRobot)) {
        if (actors[_loc2_].active) {
          _loc1_ = uint(_loc1_ + 1);
        }
      }
      _loc2_ = uint(_loc2_ + 1);
    }
    return _loc1_;
  }
}
