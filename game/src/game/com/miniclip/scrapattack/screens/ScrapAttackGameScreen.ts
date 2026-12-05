// com.miniclip.scrapattack.screens.ScrapAttackGameScreen
// The handlers are registered once and nothing overrides them: arrow fields. `_soundTrace` is declared and never
// used, as in the original.
import { implement, int } from '../../../../../flash/as3';
import { Sprite } from '../../../../../flash/display/Sprite';
import { Event } from '../../../../../flash/events/Event';
import { ProgressEvent } from '../../../../../flash/events/ProgressEvent';
import { TimerEvent } from '../../../../../flash/events/TimerEvent';
import { ApplicationDomain } from '../../../../../flash/system/ApplicationDomain';
import type { TextField } from '../../../../../flash/text/TextField';
import { Timer } from '../../../../../flash/utils/Timer';
import { Main } from '../../../../Main';
import { IGameScreen } from '../../gameutils/gamemenus/IGameScreen';
import type { ScreenContainer } from '../../gameutils/gamemenus/ScreenContainer';
import { WaveLoader } from '../../gameutils/waves/WaveLoader';
import { GameWrapper } from '../GameWrapper';
import type { ScrapAttackAudio } from '../sound/ScrapAttackAudio';
import { PersistencyManager } from '../utils/PersistencyManager';
import { Statistics } from '../utils/Statistics';
import type { YoMeLoader } from '../utils/YoMeLoader';
import { AssetsProgressBar } from './AssetsProgressBar';

export class ScrapAttackGameScreen extends Sprite implements IGameScreen {
  private _container: ScreenContainer;

  private _playerScore = 0;

  private _soundTrace: TextField | null = null;

  private _waveLoader: WaveLoader | null = null;

  private _waveLoaded = false;

  private _gameWrapper: GameWrapper | null = null;

  private _yomeLoader: YoMeLoader | null;

  private _soundManager: ScrapAttackAudio;

  private _waitTimer: Timer | null = null;

  private _progressBar: AssetsProgressBar | null = null;

  private _stats: Statistics | null = null;

  private _persistencyManager: PersistencyManager;

  constructor(param1: ScreenContainer, param2: ScrapAttackAudio, param3: YoMeLoader | null, param4: string) {
    super();
    this._persistencyManager = new PersistencyManager();
    this._container = param1;
    this._yomeLoader = param3;
    this._soundManager = param2;
    this.initWaveLoader(param4);
  }

  startLevel(param1: number): void {
    if (param1 == 0) {
      this._playerScore = 0;
    }
  }

  get currentLevel(): number {
    return 0;
  }

  get totalScore(): number {
    return this._playerScore;
  }

  show(): void {
    this._progressBar!.show();
    this.waitForWaveLoader();
  }

  hide(): void {
    this.destroyGame();
  }

  private initGame(): void {
    if (this._gameWrapper) {
      if (this.contains(this._gameWrapper)) {
        this.removeChild(this._gameWrapper);
      }
    }
    this._gameWrapper = new GameWrapper(this._waveLoader!.waves, this._yomeLoader, this._soundManager);
    this._gameWrapper.addEventListener(Event.COMPLETE, this.handleGameWrapperComplete, false, 0, true);
    this._gameWrapper.addEventListener(Event.INIT, this.handleGameWrapperInit, false, 0, true);
    this.addChild(this._gameWrapper);
    Main.trackData('GameStart');
    this._stats = new Statistics(this._gameWrapper, this._persistencyManager.getPlayCount());
    this._stats.start();
  }

  private destroyGame(): void {
    this._gameWrapper!.destroy();
    this.removeChild(this._gameWrapper!);
    this._gameWrapper = null;
  }

  private waitForWaveLoader(): void {
    this._waitTimer = new Timer(100, 0);
    this._waitTimer.addEventListener(TimerEvent.TIMER, this.handleWaitTimer);
    this._waitTimer.start();
  }

  private handleWaitTimer = (_param1: TimerEvent): void => {
    if (this._waveLoaded) {
      this._waitTimer!.removeEventListener(TimerEvent.TIMER, this.handleWaitTimer);
      this.initGame();
    }
  };

  private handleGameWrapperInit = (_param1: Event): void => {
    if (this._progressBar) {
      if (this.contains(this._progressBar)) {
        this.removeChild(this._progressBar);
      }
    }
  };

  private handleGameWrapperComplete = (_param1: Event): void => {
    this._gameWrapper!.removeEventListener(Event.COMPLETE, this.handleGameWrapperComplete);
    this._playerScore = int(this._gameWrapper!.playerScore);
    this._stats!.finish();
    Main.trackData('GameOver');
    Main.trackData('GameData', this._stats!.serialize());
    this._container.saveHighscore();
    this._persistencyManager.incrementPlayCount();
  };

  private initWaveLoader(param1: string): void {
    this._waveLoader = new WaveLoader(ApplicationDomain.currentDomain);
    this._waveLoader.addEventListener(Event.COMPLETE, this.handleWaveLoaderComplete);
    this._waveLoader.addEventListener(ProgressEvent.PROGRESS, this.handleWaveLoaderProgress);
    this._waveLoader.load(param1);
    this._progressBar = new AssetsProgressBar();
    this.addChild(this._progressBar);
  }

  private handleWaveLoaderComplete = (_param1: Event): void => {
    this._waveLoaded = true;
  };

  private handleWaveLoaderProgress = (_param1: Event): void => {
    if (this._progressBar) {
      this._progressBar.update(this._waveLoader!.percentageLoaded);
    }
  };
}
implement(ScrapAttackGameScreen, IGameScreen);
