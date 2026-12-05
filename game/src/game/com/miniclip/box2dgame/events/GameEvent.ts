// com.miniclip.box2dgame.events.GameEvent
import { Event } from '../../../../../flash/events/Event';

export class GameEvent extends Event {
  static readonly AWARD_REQUEST = 'award_request';

  static readonly AWARD_GIVEN = 'award_given';

  static readonly AWARD_NOT_GIVEN = 'award_not_given';

  private _data: unknown = undefined;

  constructor(param1: string, param2: unknown = null, param3 = false, param4 = false) {
    super(param1, param3, param4);
    this._data = param2;
  }

  get data(): unknown {
    return this._data;
  }
}
