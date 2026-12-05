// com.miniclip.gameutils.statemachine.FiniteStateMachine
import { Event } from '../../../../../flash/events/Event';
import { EventDispatcher } from '../../../../../flash/events/EventDispatcher';
import type { State } from './State';

export class FiniteStateMachine extends EventDispatcher {
  protected _currentState: State | null = null;

  protected _prevState: State | null = null;

  protected _nextState: State | null = null;

  /** final */
  update(param1 = 1): void {
    if (this._currentState) {
      this._currentState.update(param1);
    }
  }

  /** final */
  changeState(param1: State | null): void {
    if (param1) {
      if (this._currentState) {
        this._currentState.exit();
      }
      this._prevState = this._currentState;
      this._currentState = param1;
      this._currentState.enter(this);
      this.dispatchEvent(new Event(Event.CHANGE, false, false));
    }
  }

  /** final */
  gotoPreviousState(): void {
    this.changeState(this._prevState);
  }

  /** final */
  gotoNextState(): void {
    this.changeState(this._nextState);
  }

  /** final */
  setNextState(param1: State | null): void {
    this._nextState = param1;
  }

  /** final */
  get currentState(): State | null {
    return this._currentState;
  }
}
