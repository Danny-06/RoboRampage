// com.miniclip.box2dgame.events.GameMessage
import { int } from '../../../../../flash/as3';
import { Event } from '../../../../../flash/events/Event';

export class GameMessage extends Event {
  duration = 0;

  constructor(param1: string, param2: number, param3 = false, param4 = false) {
    super(param1, param3, param4);
    this.duration = int(param2);
  }
}
