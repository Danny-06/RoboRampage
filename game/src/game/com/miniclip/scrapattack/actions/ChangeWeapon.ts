// com.miniclip.scrapattack.actions.ChangeWeapon
import { int, preSuper } from '../../../../../flash/as3';
import { Action } from '../../box2dgame/actions/Action';

export class ChangeWeapon extends Action {
  static readonly CHANGE_WEAPON = 'change_weapon';

  private _offset!: number;

  constructor(param1 = 0) {
    preSuper(new.target, (self) => {
      self._offset = int(param1);
    });
    super(ChangeWeapon.CHANGE_WEAPON, 0);
  }

  get offset(): number {
    return this._offset;
  }
}
