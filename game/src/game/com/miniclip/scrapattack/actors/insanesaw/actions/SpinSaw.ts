// com.miniclip.scrapattack.actors.insanesaw.actions.SpinSaw
import { preSuper } from '../../../../../../../flash/as3';
import { Action } from '../../../../box2dgame/actions/Action';

export class SpinSaw extends Action {
  static readonly SPIN_SAW = 'spin_saw';

  private _spinning!: boolean;

  constructor(param1: boolean) {
    preSuper(new.target, (self) => {
      self._spinning = param1;
    });
    super(SpinSaw.SPIN_SAW, 0);
  }

  get spinning(): boolean {
    return this._spinning;
  }
}
