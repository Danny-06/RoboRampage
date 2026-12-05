// com.miniclip.scrapattack.hud.Button
import { int } from '../../../../../flash/as3';
import type { MovieClip } from '../../../../../flash/display/MovieClip';
import { EventDispatcher } from '../../../../../flash/events/EventDispatcher';
import { MouseEvent } from '../../../../../flash/events/MouseEvent';

export class Button extends EventDispatcher {
  private _button: MovieClip;

  private _onFrame = 0;

  private _offFrame = 0;

  private _state = false;

  constructor(param1: MovieClip, param2: number, param3: number) {
    super();
    this._button = param1;
    this._onFrame = int(param2);
    this._offFrame = int(param3);
    param1.buttonMode = true;
    param1.useHandCursor = true;
    param1.addEventListener(MouseEvent.CLICK, this.handleClick);
    this.state = false;
  }

  set state(param1: boolean) {
    this._state = param1;
    this._button.gotoAndStop(this._state ? this._onFrame : this._offFrame);
  }

  get state(): boolean {
    return this._state;
  }

  private handleClick = (param1: MouseEvent): void => {
    this.dispatchEvent(param1);
  };
}
