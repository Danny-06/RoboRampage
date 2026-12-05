// com.miniclip.scrapattack.hud.ButtonEvent
import { Event } from '../../../../../flash/events/Event';

export class ButtonEvent extends Event {
  static readonly PAUSE = 'pause';

  static readonly AUDIO = 'audio';

  state = false;

  constructor(param1: string, param2: boolean, param3 = false, param4 = false) {
    super(param1, param3, param4);
    this.state = param2;
  }
}
