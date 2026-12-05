// The local stand-in for the Miniclip portal (`com.miniclip.MiniclipGameManager`, PLAN.md question 3 and the port
// map's portal rows): no login, no tracking, no outbound links. High scores and awards are Phase 7; until then
// they are stubs that report once, and the high-score box closes itself so the game's flow goes on.
//
// The original's manager loads its services, then dispatches READY and GAME_READY; here both come on the next
// tick after init().
import type { DisplayObjectContainer } from '../flash/display/DisplayObjectContainer';
import { EventDispatcher } from '../flash/events/EventDispatcher';
import { queueForTick } from '../runtime/later';
import { stub } from '../runtime/stub';
import { GameManagerEvent, HighscoreEvent } from './events';

export class GameServices extends EventDispatcher {
  validateLocation(): boolean {
    return true;
  }

  showHighscores(_param1 = 0): void {
    stub('GameServices.showHighscores');
    queueForTick(() => this.dispatchEvent(new HighscoreEvent(HighscoreEvent.CLOSE)), 'highscores');
  }

  saveHighscore(_param1: number, _param2 = 0): void {
    stub('GameServices.saveHighscore');
    queueForTick(() => this.dispatchEvent(new HighscoreEvent(HighscoreEvent.CLOSE)), 'highscores');
  }

  giveAward(_param1: number): void {
    stub('GameServices.giveAward');
  }

  /** Tracking is dropped on purpose: nothing leaves the page. */
  trackData(_param1: string, _param2 = '', _param3: object | null = null, _param4 = false): void {}

  /** No portal account. */
  get userDetails(): Record<string, unknown> | null {
    return null;
  }
}

export class GamePlayer {
  isAlreadyLoggedIn(): boolean {
    return false;
  }
}

export class GameManager extends EventDispatcher {
  private _ready = false;

  readonly services = new GameServices();

  readonly player = new GamePlayer();

  init(_param1: DisplayObjectContainer | null): void {
    queueForTick(() => {
      this._ready = true;
      this.dispatchEvent(new GameManagerEvent(GameManagerEvent.READY));
      this.dispatchEvent(new GameManagerEvent(GameManagerEvent.GAME_READY));
    }, 'game manager');
  }

  get ready(): boolean {
    return this._ready;
  }
}

/** `com.miniclip.MiniclipGameManager`, the original's package-level constant. */
export const MiniclipGameManager = new GameManager();
