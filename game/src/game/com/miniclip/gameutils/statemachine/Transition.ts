// com.miniclip.gameutils.statemachine.Transition
import type { FiniteStateMachine } from './FiniteStateMachine';
import { State } from './State';

export class Transition extends State {
  private _duration: number = NaN;

  private _elapsed: number = NaN;

  private _nextState: State | null = null;

  constructor(param1: number) {
    super();
    this._duration = param1;
  }

  override enter(param1: FiniteStateMachine): void {
    super.enter(param1);
    this.startTransition();
  }

  override exit(): void {}

  override update(param1: number): void {
    this.stepTransition(param1);
  }

  private startTransition(): void {
    this._elapsed = 0;
  }

  private stepTransition(param1: number): void {
    if (this._nextState) {
      this._fsm!.setNextState(this._nextState);
    }
    this._elapsed += param1;
    if (this._duration >= 0 && this._elapsed >= this._duration && Boolean(this._fsm)) {
      this._fsm!.gotoNextState();
    }
  }

  set nextState(param1: State | null) {
    this._nextState = param1;
  }

  get nextState(): State | null {
    return this._nextState;
  }

  get elapsed(): number {
    return this._elapsed;
  }

  protected get duration(): number {
    return this._duration;
  }
}
