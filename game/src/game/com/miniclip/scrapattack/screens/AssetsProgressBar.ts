// com.miniclip.scrapattack.screens.AssetsProgressBar
import { int } from '../../../../../flash/as3';
import { TimerEvent } from '../../../../../flash/events/TimerEvent';
import { Timer } from '../../../../../flash/utils/Timer';
import { WaitingToPlayScreen } from '../../../../assets/WaitingToPlayScreen';

export class AssetsProgressBar extends WaitingToPlayScreen {
  private _tmr: Timer | null = null;

  constructor() {
    super();
    this.progressbar.gotoAndStop(1);
    this.message.visible = false;
  }

  update(param1: number): void {
    let _loc2_ = int(param1);
    _loc2_ = int(Math.max(1, Math.min(100, _loc2_)));
    this.progressbar.gotoAndStop(_loc2_);
  }

  show(): void {
    this._tmr = new Timer(500, 1);
    this._tmr.addEventListener(TimerEvent.TIMER_COMPLETE, this.handleTimerComplete, false, 0, true);
    this._tmr.start();
  }

  private handleTimerComplete = (_param1: TimerEvent): void => {
    this._tmr!.removeEventListener(TimerEvent.TIMER_COMPLETE, this.handleTimerComplete);
    this.message.visible = true;
  };
}
