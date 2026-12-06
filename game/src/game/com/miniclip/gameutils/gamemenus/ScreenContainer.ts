// com.miniclip.gameutils.gamemenus.ScreenContainer
import { as, asA, int, uint } from '../../../../../flash/as3';
import type { DisplayObject } from '../../../../../flash/display/DisplayObject';
import { Sprite } from '../../../../../flash/display/Sprite';
import { Event } from '../../../../../flash/events/Event';
import { GameManagerEvent, HighscoreEvent } from '../../../../../services/events';
import { MiniclipGameManager } from '../../../../../services/MiniclipGameManager';
import type { TopLayerClass } from '../../scrapattack/screens/TopLayerClass';
import { GameInfo } from './GameInfo';
import { GameScreen } from './GameScreen';
import { Highscores } from './Highscores';
import { IGameScreen } from './IGameScreen';
import type { IScreen } from './IScreen';

export class ScreenContainer extends Sprite {
  /** A subclass may set it before super(...) (trap 20): no initialiser. */
  gameInfo!: GameInfo | null;

  /** The original's `Object` keyed by screen id. */
  protected _screens = new Map<string, IScreen>();

  protected _currentScreen: IScreen | null = null;

  protected _topLayer: TopLayerClass | null = null;

  protected _backgroundColor = 0;

  constructor() {
    super();
    if (!this.gameInfo) {
      this.gameInfo = new GameInfo();
    }
    this.tabEnabled = false;
    this.tabChildren = false;
    if (this.stage) {
      this.handleAddedToStage();
    } else {
      this.addEventListener(Event.ADDED_TO_STAGE, this.handleAddedToStage);
    }
  }

  protected init(): void {}

  protected addScreen(param1: string, param2: IScreen): IScreen {
    this._screens.set(param1, param2);
    return param2;
  }

  goToScreen(param1: string, _param2 = 0): void {
    this.showScreen(param1);
  }

  showScreen(param1: string): void {
    const _loc2_ = this._screens.get(param1);
    if (_loc2_) {
      if (this._currentScreen) {
        if (this.contains(this._currentScreen as unknown as Sprite)) {
          this._currentScreen.hide();
          this.removeChild(this._currentScreen as unknown as Sprite);
        }
      }
      this._currentScreen = _loc2_;
      this.addChild(this._currentScreen as unknown as Sprite);
      this._currentScreen.show();
      return;
    }
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- the original throws a String
    throw "ERROR! Screen with id: '" + param1 + "' was not found.";
  }

  startGame(): void {
    this.startLevel(0);
  }

  continueGame(): void {
    const _loc1_ = 0;
    this.startLevel(_loc1_);
  }

  startLevel(param1: number): void {
    param1 = int(param1);
    this.showScreen('GameScreen');
    const _loc2_ = asA<IGameScreen>(this._currentScreen, IGameScreen);
    if (_loc2_) {
      _loc2_.startLevel(param1);
    }
  }

  saveHighscore(param1 = 0): void {
    param1 = int(param1);
    let _loc2_: Highscores | null;
    if (this._screens.get('Highscores')) {
      this.showScreen('Highscores');
      _loc2_ = as(this._currentScreen, Highscores);
      _loc2_!.saveScore(this.totalScore, param1);
    } else {
      MiniclipGameManager.services.saveHighscore(this.totalScore, uint(param1));
    }
  }

  showHighscores(param1 = 0): void {
    param1 = int(param1);
    let _loc2_: Highscores | null;
    if (this._screens.get('Highscores')) {
      this.showScreen('Highscores');
      _loc2_ = as(this._currentScreen, Highscores);
      _loc2_!.showHighscores(param1);
    } else {
      MiniclipGameManager.services.showHighscores(uint(param1));
    }
  }

  private handleAddedToStage = (_param1: Event | null = null): void => {
    this.removeEventListener(Event.ADDED_TO_STAGE, this.handleAddedToStage);
    this.initGameManager();
  };

  private addBackground(): void {
    this.graphics.beginFill(this._backgroundColor, 1);
    this.graphics.drawRect(0, 0, this.stage!.stageWidth, this.stage!.stageHeight);
    this.graphics.endFill();
  }

  private initGameManager(): void {
    MiniclipGameManager.addEventListener(GameManagerEvent.GAME_READY, this.handleGameManagerReady);
    MiniclipGameManager.init(this.stage);
  }

  override addChild<T extends DisplayObject>(param1: T): T {
    const _loc2_ = super.addChild(param1);
    if (this._topLayer) {
      this.swapChildren(_loc2_, this._topLayer);
    }
    return _loc2_;
  }

  private handleGameManagerReady = (_param1: Event): void => {
    // As the original: removes READY, not GAME_READY, so this listener stays.
    MiniclipGameManager.removeEventListener(GameManagerEvent.READY, this.handleGameManagerReady);
    this.addBackground();
    if (MiniclipGameManager.services.validateLocation()) {
      MiniclipGameManager.services.addEventListener(HighscoreEvent.CLOSE, this.handleHSBClosed);
      this.init();
    }
  };

  private handleHSBClosed = (_param1: HighscoreEvent): void => {
    if (!this._screens.get('Highscores')) {
      this.goToScreen('MainMenu');
    }
  };

  get currentLevel(): number {
    const _loc1_ = as(this._screens.get('GameScreen'), GameScreen);
    return _loc1_!.currentLevel;
  }

  get totalScore(): number {
    const _loc1_ = asA<IGameScreen>(this._screens.get('GameScreen'), IGameScreen);
    if (_loc1_) {
      return _loc1_.totalScore;
    }
    return 0;
  }
}
