// fl.transitions.TweenEvent, ported from the class compiled into the SWF (Adobe's component library).
import { Event } from '../../flash/events/Event';

export class TweenEvent extends Event {
  static readonly MOTION_START = 'motionStart';
  static readonly MOTION_STOP = 'motionStop';
  static readonly MOTION_FINISH = 'motionFinish';
  static readonly MOTION_CHANGE = 'motionChange';
  static readonly MOTION_RESUME = 'motionResume';
  static readonly MOTION_LOOP = 'motionLoop';
  time: number;
  position: number;
  constructor(type: string, time: number, position: number, bubbles = false, cancelable = false) {
    super(type, bubbles, cancelable);
    this.time = time;
    this.position = position;
  }
  override clone(): Event {
    return new TweenEvent(this.type, this.time, this.position, this.bubbles, this.cancelable);
  }
}
