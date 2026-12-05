// The portal's events the game listens to (com.miniclip.events.*), with the original names and values.
import { Event } from '../flash/events/Event';

export class GameManagerEvent extends Event {
  static readonly ADD_CONTEXTMENU = 'gamemanager_add_contextmenu';

  static readonly PLAY = 'gamemanager_play';

  static readonly READY = 'gamemanager_ready';

  static readonly GAME_READY = 'gamemanager_game_ready';

  static readonly GAME_ENABLE = 'gamemanager_game_enable';

  static readonly GAME_DISABLE = 'gamemanager_game_disable';

  private _message: string;

  constructor(param1: string, param2 = '', param3 = false, param4 = false) {
    super(param1, param3, param4);
    this._message = param2;
  }

  get message(): string {
    return this._message;
  }
}

export class HighscoreEvent extends Event {
  static readonly CLOSE = 'highscore_close';
}

export class AwardsEvent extends Event {
  static readonly SUCCESS = 'awards_success';

  static readonly FAIL = 'awards_fail';

  static readonly ERROR = 'awards_error';

  /** The award the service answered for (`{ id }` on SUCCESS); the offline stand-in sends none, as the original's. */
  data: unknown = null;
}

export class AvatarEvent extends Event {
  static readonly READY = 'ready';

  static readonly ERROR = 'error';
}
