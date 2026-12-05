// com.miniclip.scrapattack.GameOverSequence
// `_world` and `_score` are declared and never used, as in the original.
import { TimerEvent } from '../../../../flash/events/TimerEvent';
import { Timer } from '../../../../flash/utils/Timer';
import type { World } from '../box2dgame/World';
import { TextMessage } from '../box2dgame/events/TextMessage';
import type { GameWrapper } from './GameWrapper';
import { ScrapAttackAudio } from './sound/ScrapAttackAudio';

export class GameOverSequence {
  private _tmr: Timer;

  private _world: World | null = null;

  private _score = NaN;

  private _record: boolean;

  private _gameWrapper: GameWrapper | null;

  constructor(param1: GameWrapper, param2: boolean) {
    this._gameWrapper = param1;
    this._record = param2;
    this._tmr = new Timer(1000, 12);
    this._tmr.addEventListener(TimerEvent.TIMER, this.handleTimer, false, 0, true);
    this._tmr.start();
    this._gameWrapper.world!.requestSoundEffect(ScrapAttackAudio.GAME_OVER_THEME);
  }

  private handleTimer = (_param1: TimerEvent): void => {
    let _loc2_ = '';
    switch (this._tmr.currentCount) {
      case 1:
        _loc2_ = 'OUT OF ENERGY';
        this._gameWrapper!.world!.requestMessage(new TextMessage(2, _loc2_, ''));
        this._gameWrapper!.world!.requestSoundEffect(ScrapAttackAudio.VOICE_OUT_OF_ENERGY);
        break;
      case 2:
        break;
      case 3:
        if (this._record) {
          _loc2_ = 'NEW HEIGHT RECORD!';
          this._gameWrapper!.world!.requestMessage(new TextMessage(2, _loc2_, ''));
          this._gameWrapper!.world!.requestSoundEffect(ScrapAttackAudio.VOICE_NEW_HEIGHT_RECORD);
        } else {
          this.reportScore(4);
        }
        break;
      case 4:
        if (!this._record) {
          this.reportScore(2);
        }
        break;
      default:
        this.reportScore(2);
    }
  };

  private reportScore(param1: number): void {
    if (!this._gameWrapper) {
      return;
    }
    if (!this._gameWrapper.world) {
      return;
    }
    let _loc2_ = '';
    let _loc3_ = '' + String(Math.round(this._gameWrapper.playerScore));
    _loc3_ = _loc3_.replace(/(\d)(?=(\d\d\d)+$)/g, '$1,');
    _loc2_ = 'TOTAL SCORE: ' + _loc3_;
    this._gameWrapper.world.requestMessage(new TextMessage(param1, _loc2_, ''));
  }
}
