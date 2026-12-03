// flash.events.Event
export const EventPhase = { CAPTURING_PHASE: 1, AT_TARGET: 2, BUBBLING_PHASE: 3 } as const;

export class Event {
  static readonly ACTIVATE = 'activate';
  static readonly ADDED = 'added';
  static readonly ADDED_TO_STAGE = 'addedToStage';
  static readonly CHANGE = 'change';
  static readonly COMPLETE = 'complete';
  static readonly DEACTIVATE = 'deactivate';
  static readonly ENTER_FRAME = 'enterFrame';
  static readonly INIT = 'init';
  static readonly REMOVED = 'removed';
  static readonly REMOVED_FROM_STAGE = 'removedFromStage';
  static readonly SOUND_COMPLETE = 'soundComplete';

  readonly type: string;
  readonly bubbles: boolean;
  readonly cancelable: boolean;
  /** @internal set by EventDispatcher */
  _target: object | null = null;
  /** @internal */
  _currentTarget: object | null = null;
  /** @internal */
  _phase = 0;
  /** @internal */
  _stopped = false;
  /** @internal */
  _stoppedNow = false;
  private _prevented = false;

  constructor(type: string, bubbles = false, cancelable = false) {
    this.type = type;
    this.bubbles = bubbles;
    this.cancelable = cancelable;
  }

  get target(): object | null {
    return this._target;
  }
  get currentTarget(): object | null {
    return this._currentTarget;
  }
  get eventPhase(): number {
    return this._phase;
  }

  /** A copy with the same type and options. Subclasses with more data override it, as in Flash. */
  clone(): Event {
    return new Event(this.type, this.bubbles, this.cancelable);
  }

  stopPropagation(): void {
    this._stopped = true;
  }
  stopImmediatePropagation(): void {
    this._stopped = true;
    this._stoppedNow = true;
  }
  preventDefault(): void {
    if (this.cancelable) this._prevented = true;
  }
  isDefaultPrevented(): boolean {
    return this._prevented;
  }

  toString(): string {
    return `[Event type="${this.type}" bubbles=${this.bubbles} cancelable=${this.cancelable} eventPhase=${this._phase}]`;
  }
}
