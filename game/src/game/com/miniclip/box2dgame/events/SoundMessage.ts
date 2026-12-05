// com.miniclip.box2dgame.events.SoundMessage
import { int } from '../../../../../flash/as3';
import { GameMessage } from './GameMessage';

export class SoundMessage extends GameMessage {
  static readonly SOUND = 'sound';

  static readonly SOUND_STOP = 'sound_stop';

  id: string | null = null;

  position = 0;

  delay = 0;

  constructor(param1: string, param2: number, param3: string | null, param4 = -1, param5 = -1) {
    super(param1, param2);
    this.id = param3;
    this.position = int(param4);
    this.delay = int(param5);
  }
}
