// com.miniclip.scrapattack.fsm.RobotState
//
// The original sets its fields before super(...). Transition's and State's constructors call nothing overridden,
// but the order is kept with preSuper all the same, as State's family root expects (trap 20).
import { preSuper } from '../../../../../flash/as3';
import { Transition } from '../../gameutils/statemachine/Transition';
import type { Robot } from '../actors/Robot';

export class RobotState extends Transition {
  private _pose!: string;

  protected _character!: Robot;

  constructor(param1: Robot, param2 = '', param3 = -1) {
    preSuper(new.target, (self) => {
      self._character = param1;
      self._pose = param2;
    });
    super(param3);
  }

  takeDamage(param1: number): number {
    return param1;
  }

  get pose(): string {
    return this._pose;
  }
}
