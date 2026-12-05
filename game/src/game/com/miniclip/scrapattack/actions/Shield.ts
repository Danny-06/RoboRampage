// com.miniclip.scrapattack.actions.Shield
import { preSuper } from '../../../../../flash/as3';
import { Action } from '../../box2dgame/actions/Action';

export class Shield extends Action {
  static readonly SHIELD = 'shield';

  private _shieldOn!: boolean;

  constructor(param1: boolean) {
    preSuper(new.target, (self) => {
      self._shieldOn = param1;
    });
    super(Shield.SHIELD, 0);
  }

  get shieldOn(): boolean {
    return this._shieldOn;
  }
}
