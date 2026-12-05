// com.miniclip.gameutils.waves.WavePlayerEvent
import { GameEvent } from '../../box2dgame/events/GameEvent';

export class WavePlayerEvent extends GameEvent {
  static readonly WAVE_FINISHED = 'wave_finished';

  static readonly SPAWN = 'spawn';
}
