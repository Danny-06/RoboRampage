// com.miniclip.scrapattack.sound.PlayDelay
import { int } from '../../../../../flash/as3';
import { Timer } from '../../../../../flash/utils/Timer';

export class PlayDelay extends Timer {
  name: string | null = null;

  position = 0;

  constructor(param1: number, param2: string | null, param3: number) {
    super(param1, 1);
    this.name = param2;
    this.position = int(param3);
  }
}
