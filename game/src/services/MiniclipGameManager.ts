// The local stand-in for the Miniclip portal (`com.miniclip.MiniclipGameManager`, PLAN.md question 3 and the port
// map's portal rows): no login, no tracking, no outbound links. High scores are local (`highscores.ts`): the box
// (`highscoreBox.ts`, docs/deviations.md DV6) takes the place of the portal's and dispatches HighscoreEvent.CLOSE
// on the next tick after it closes, as the game expects. The level argument is ignored: one table. Awards are local
// too (`awards.ts`, DV11): giveAward answers as the portal did, SUCCESS with the award for a new one (AwardsManager
// plays its "new award" voice, and a banner shows it) and FAIL for one already earned. A game that saves no score
// (DV8) saves no award either: it gets the game's own offline answer (`com.miniclip.gamemanager.MiniclipServices`,
// which the projector reference ran), SUCCESS without data, which AwardsManager ignores.
//
// The original's manager loads its services, then dispatches READY and GAME_READY; here both come on the next
// tick after init().
import type { DisplayObjectContainer } from '../flash/display/DisplayObjectContainer';
import { EventDispatcher } from '../flash/events/EventDispatcher';
import { queueForTick } from '../runtime/later';
import { AwardsEvent, GameManagerEvent, HighscoreEvent } from './events';
import { showAwardBanner } from './awardBanner';
import { earnAward } from './awards';
import { showHighscoreBox } from './highscoreBox';
import { scoresOffReason } from '../extras/settings';

export class GameServices extends EventDispatcher {
  validateLocation(): boolean {
    return true;
  }

  showHighscores(_param1 = 0): void {
    this.openBox(null);
  }

  saveHighscore(param1: number, _param2 = 0): void {
    // DV8: a game played in cheat mode, or on the test level, saves no score; the table shows, with why.
    const off = scoresOffReason();
    if (off) this.openBox(null, `NO SCORE SAVED: ${off === 'cheats' ? 'CHEATS WERE ON' : 'TEST LEVEL'}`);
    else this.openBox(param1);
  }

  private openBox(score: number | null, notice?: string): void {
    const closed = () =>
      queueForTick(() => this.dispatchEvent(new HighscoreEvent(HighscoreEvent.CLOSE)), 'highscores');
    // Without a page (unit tests) there is nothing to show: the box closes at once.
    if (typeof document === 'undefined') closed();
    else showHighscoreBox(score, { onClose: closed, notice });
  }

  giveAward(param1: number): void {
    if (!(param1 > 0)) {
      this.dispatchEvent(new AwardsEvent(AwardsEvent.FAIL));
      return;
    }
    // DV8: a cheat game or a test-level game earns nothing; the offline stand-in's answer.
    if (scoresOffReason()) {
      this.dispatchEvent(new AwardsEvent(AwardsEvent.SUCCESS));
      return;
    }
    if (earnAward(param1)) {
      const e = new AwardsEvent(AwardsEvent.SUCCESS);
      e.data = { id: param1 };
      this.dispatchEvent(e);
      showAwardBanner(param1);
    } else {
      this.dispatchEvent(new AwardsEvent(AwardsEvent.FAIL));
    }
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
