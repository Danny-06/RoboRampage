// fl.transitions.Tween, ported line for line from the class compiled into the SWF (Adobe's component library).
// Without FPS set it advances on the enterFrame of a clip of its own, which is not on the stage: enterFrame goes
// to every listener whether or not the object is on the display list (docs/architecture.md).
import { Event } from '../../flash/events/Event';
import { EventDispatcher } from '../../flash/events/EventDispatcher';
import { TimerEvent } from '../../flash/events/TimerEvent';
import { MovieClip } from '../../flash/display/MovieClip';
import { Timer } from '../../flash/utils/Timer';
import { getTimer } from '../../flash/utils/timing';
import { TweenEvent } from './TweenEvent';

export type EaseFunction = (t: number, b: number, c: number, d: number) => number;

export class Tween extends EventDispatcher {
  protected static _mc = new MovieClip();

  isPlaying = false;
  obj: Record<string, unknown> | null = null;
  prop = '';
  func: EaseFunction = (t, b, c, d) => (c * t) / d + b;
  begin = NaN;
  change = NaN;
  useSeconds = false;
  prevTime = NaN;
  prevPos = NaN;
  looping = false;
  private _duration = NaN;
  private _time = NaN;
  private _fps = NaN;
  private _position = NaN;
  private _startTime = NaN;
  private _finish = NaN;
  private _timer: Timer | null = null;

  constructor(
    obj?: object | null, // TerrainSpriteCtrl passes null with an empty prop: a timer that moves nothing
    prop?: string,
    func?: EaseFunction | null,
    begin?: number,
    finish?: number,
    duration?: number,
    useSeconds = false,
  ) {
    super();
    if (obj === undefined) return; // ActionScript: `if (!arguments.length) return;`
    this.obj = obj as Record<string, unknown>;
    this.prop = prop ?? '';
    this.begin = begin ?? NaN;
    this.position = begin ?? NaN;
    this.duration = duration ?? NaN;
    this.useSeconds = useSeconds;
    if (typeof func === 'function') this.func = func;
    this.finish = finish ?? NaN;
    this._timer = new Timer(100);
    this.start();
  }

  get time(): number {
    return this._time;
  }
  set time(t: number) {
    this.prevTime = this._time;
    if (t > this.duration) {
      if (this.looping) {
        this.rewind(t - this._duration);
        this.update();
        this.dispatchEvent(new TweenEvent(TweenEvent.MOTION_LOOP, this._time, this._position));
      } else {
        if (this.useSeconds) {
          this._time = this._duration;
          this.update();
        }
        this.stop();
        this.dispatchEvent(new TweenEvent(TweenEvent.MOTION_FINISH, this._time, this._position));
      }
    } else if (t < 0) {
      this.rewind();
      this.update();
    } else {
      this._time = t;
      this.update();
    }
  }

  get duration(): number {
    return this._duration;
  }
  set duration(d: number) {
    this._duration = d <= 0 ? Infinity : d;
  }

  get FPS(): number {
    return this._fps;
  }
  set FPS(fps: number) {
    const wasPlaying = this.isPlaying;
    this.stopEnterFrame();
    this._fps = fps;
    if (wasPlaying) this.startEnterFrame();
  }

  get position(): number {
    return this.getPosition(this._time);
  }
  set position(p: number) {
    this.setPosition(p);
  }

  getPosition(t = NaN): number {
    if (isNaN(t)) t = this._time;
    return this.func(t, this.begin, this.change, this._duration);
  }

  setPosition(p: number): void {
    this.prevPos = this._position;
    if (this.prop.length) this.obj![this.prop] = this._position = p;
    this.dispatchEvent(new TweenEvent(TweenEvent.MOTION_CHANGE, this._time, this._position));
  }

  get finish(): number {
    return this.begin + this.change;
  }
  set finish(f: number) {
    this.change = f - this.begin;
  }

  continueTo(finish: number, duration: number): void {
    this.begin = this.position;
    this.finish = finish;
    if (!isNaN(duration)) this.duration = duration;
    this.start();
  }

  yoyo(): void {
    this.continueTo(this.begin, this.time);
  }

  protected startEnterFrame(): void {
    if (isNaN(this._fps)) {
      Tween._mc.addEventListener(Event.ENTER_FRAME, this.onEnterFrame, false, 0, true);
    } else {
      this._timer!.delay = 1000 / this._fps;
      this._timer!.addEventListener(TimerEvent.TIMER, this.timerHandler, false, 0, true);
      this._timer!.start();
    }
    this.isPlaying = true;
  }

  protected stopEnterFrame(): void {
    if (isNaN(this._fps)) Tween._mc.removeEventListener(Event.ENTER_FRAME, this.onEnterFrame);
    else this._timer!.stop();
    this.isPlaying = false;
  }

  start(): void {
    this.rewind();
    this.startEnterFrame();
    this.dispatchEvent(new TweenEvent(TweenEvent.MOTION_START, this._time, this._position));
  }

  stop(): void {
    this.stopEnterFrame();
    this.dispatchEvent(new TweenEvent(TweenEvent.MOTION_STOP, this._time, this._position));
  }

  resume(): void {
    this.fixTime();
    this.startEnterFrame();
    this.dispatchEvent(new TweenEvent(TweenEvent.MOTION_RESUME, this._time, this._position));
  }

  rewind(t = 0): void {
    this._time = t;
    this.fixTime();
    this.update();
  }

  fforward(): void {
    this.time = this._duration;
    this.fixTime();
  }

  nextFrame(): void {
    if (this.useSeconds) this.time = (getTimer() - this._startTime) / 1000;
    else this.time = this._time + 1;
  }

  protected onEnterFrame = (_e: Event): void => {
    this.nextFrame();
  };

  protected timerHandler = (e: Event): void => {
    this.nextFrame();
    (e as TimerEvent).updateAfterEvent();
  };

  prevFrame(): void {
    if (!this.useSeconds) this.time = this._time - 1;
  }

  private fixTime(): void {
    if (this.useSeconds) this._startTime = getTimer() - this._time * 1000;
  }

  private update(): void {
    this.setPosition(this.getPosition(this._time));
  }
}
