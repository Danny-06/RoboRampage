// com.miniclip.box2dgame.actions.Action
import { AS3Object, int } from '../../../../../flash/as3';

/** Root of a family with pre-super code (Fly), so it extends AS3Object (docs/port-conventions.md, trap 20). */
export class Action extends AS3Object {
  static readonly NULL = 'null';

  static readonly STAND = 'stand';

  static readonly TURN = 'turn';

  static readonly WALK = 'walk';

  static readonly RUN = 'run';

  static readonly AIRWALK = 'airwalk';

  static readonly JUMP = 'jump';

  static readonly FLY = 'fly';

  static readonly DROP = 'drop';

  static readonly DIE = 'die';

  static readonly ROLL = 'roll';

  static readonly REST = 'rest';

  static readonly SHOOT = 'shoot';

  static readonly STOP_SHOOTING = 'stopshooting';

  private _id: string | null = null;

  orientation = 0;

  constructor(param1: string, param2 = 0) {
    super();
    this._id = param1;
    this.orientation = int(param2);
  }

  get id(): string | null {
    return this._id;
  }

  override toString(): string {
    return '{Action|id:' + this.id + '}';
  }
}
