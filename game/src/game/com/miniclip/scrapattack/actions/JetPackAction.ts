// com.miniclip.scrapattack.actions.JetPackAction
import { Action } from '../../box2dgame/actions/Action';

export class JetPackAction extends Action {
  static readonly JETPACK = 'jetpack';

  activated = false;

  constructor(param1 = false) {
    super(JetPackAction.JETPACK, 0);
    this.activated = param1;
  }
}
