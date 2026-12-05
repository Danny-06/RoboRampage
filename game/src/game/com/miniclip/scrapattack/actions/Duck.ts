// com.miniclip.scrapattack.actions.Duck
import { Action } from '../../box2dgame/actions/Action';

export class Duck extends Action {
  static readonly DUCK = 'duck';

  constructor() {
    super('duck');
  }
}
