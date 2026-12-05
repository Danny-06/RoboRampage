// com.miniclip.scrapattack.actors.dronebopper.states.DropState
// The original sets `_weaponsBits` before super(...) and never reads it.
import { preSuper, uint } from '../../../../../../../flash/as3';
import { Point } from '../../../../../../../flash/geom/Point';
import type { FiniteStateMachine } from '../../../../gameutils/statemachine/FiniteStateMachine';
import type { EnemyRobot } from '../../EnemyRobot';
import { DroneBopperState } from './DroneBopperState';

export class DropState extends DroneBopperState {
  private _weaponsBits!: number;

  constructor(param1: EnemyRobot, param2 = 0) {
    preSuper(new.target, (self) => {
      self._weaponsBits = uint(param2);
    });
    super(param1, 'drop', 2);
  }

  override enter(param1: FiniteStateMachine): void {
    let _loc2_: Point | null = null;
    super.enter(param1);
    this.nextState = this.fsm.flyState;
    if (this._owner.cargo != null) {
      _loc2_ = this._owner.position.clone();
      _loc2_.y += 4;
      this._owner.cargo.setPosition(_loc2_.add(new Point(0, -1)));
      this._owner.cargo.setLinearVelocity(this._owner.linearVelocity.clone());
      this._owner.world.addActor(this._owner.cargo);
      this._owner.cargo = null;
    }
  }

  override navigate(param1: number): void {
    const terrain = this._owner.terrain!;
    this._flyTarget.x = this._owner.target!.position.x;
    this._flyTarget.y = terrain.surface.highestElevation + terrain.position.y - 12;
    super.navigate(param1);
  }
}
