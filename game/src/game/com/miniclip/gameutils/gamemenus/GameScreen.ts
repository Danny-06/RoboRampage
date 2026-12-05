// com.miniclip.gameutils.gamemenus.GameScreen
import { as, int, preSuper } from '../../../../../flash/as3';
import { SimpleButton } from '../../../../../flash/display/SimpleButton';
import type { Event } from '../../../../../flash/events/Event';
import { MouseEvent } from '../../../../../flash/events/MouseEvent';
import { BaseScreen, type SpriteClass } from './BaseScreen';
import { CutScene } from './CutScene';
import { LoadingGameGfx } from './gfx/LoadingGameGfx';
import type { ScreenContainer } from './ScreenContainer';

export class GameScreen extends BaseScreen {
  // Overrides initGFX, which BaseScreen's constructor calls: initialisers in preSuper (trap 20).
  protected _currentLevel!: number;

  protected _totalScore!: number;

  protected _cutScene!: CutScene | null;

  useCutScenes!: boolean;

  constructor(param1: ScreenContainer, param2: SpriteClass | null = null) {
    preSuper(new.target, (self) => {
      self._currentLevel = 0;
      self._totalScore = 0;
      self._cutScene = null;
      self.useCutScenes = false;
    });
    if (!param2) {
      param2 = LoadingGameGfx;
    }
    super(param1, param2);
  }

  startLevel(param1: number): void {
    this._currentLevel = int(param1);
    if (this.useCutScenes) {
      this.playCutScene();
    } else {
      this.startGame();
    }
  }

  protected override initGFX(): void {
    const _loc1_ = as(this._gfx!.getChildByName('btnBack'), SimpleButton);
    if (_loc1_) {
      _loc1_.addEventListener(MouseEvent.CLICK, this.handleClickBack);
    }
  }

  protected startGame(): void {}

  protected playCutScene(): void {
    if (this._currentLevel < 0) {
      return;
    }
    this.hideLoadingScreen();
    if (this._cutScene) {
      this._cutScene.addEventListener(CutScene.SKIPPED, this.handleCutSceneSkipped, false, 0, true);
      this._cutScene.addEventListener(CutScene.FINISHED, this.handleCutSceneFinished, false, 0, true);
      this.addChild(this._cutScene);
    } else {
      this.startGame();
    }
  }

  protected removeCutScene(): void {
    if (this._cutScene) {
      this._cutScene.removeEventListener(CutScene.SKIPPED, this.handleCutSceneSkipped);
      this._cutScene.removeEventListener(CutScene.FINISHED, this.handleCutSceneFinished);
      if (this.contains(this._cutScene)) {
        this.removeChild(this._cutScene);
      }
    }
  }

  protected showLoadingScreen(): void {
    if (this._gfx) {
      if (!this.contains(this._gfx)) {
        this.addChild(this._gfx);
      }
    }
  }

  protected hideLoadingScreen(): void {
    if (this._gfx) {
      if (this.contains(this._gfx)) {
        this.removeChild(this._gfx);
      }
    }
  }

  private _startGame(): void {
    if (this._currentLevel < 0) {
      return;
    }
    this.hideLoadingScreen();
    this.removeCutScene();
    this.startGame();
  }

  private handleCutSceneFinished = (_param1: Event): void => {
    this._startGame();
  };

  private handleCutSceneSkipped = (_param1: Event): void => {
    this._startGame();
  };

  get currentLevel(): number {
    return this._currentLevel;
  }

  set currentLevel(param1: number) {
    this._currentLevel = int(param1);
  }

  get totalScore(): number {
    return this._totalScore;
  }

  set totalScore(param1: number) {
    this._totalScore = param1;
  }

  get cutScene(): CutScene | null {
    return this._cutScene;
  }

  set cutScene(param1: CutScene | null) {
    this._cutScene = param1;
    this.useCutScenes = param1 != null;
  }
}
