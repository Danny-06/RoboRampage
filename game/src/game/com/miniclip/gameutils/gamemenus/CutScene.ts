// com.miniclip.gameutils.gamemenus.CutScene
import type { InteractiveObject } from '../../../../../flash/display/InteractiveObject';
import { Loader } from '../../../../../flash/display/Loader';
import { MovieClip } from '../../../../../flash/display/MovieClip';
import { Sprite } from '../../../../../flash/display/Sprite';
import { Event } from '../../../../../flash/events/Event';
import { MouseEvent } from '../../../../../flash/events/MouseEvent';
import { URLRequest } from '../../../../../flash/net/URLRequest';

export class CutScene extends Sprite {
  static readonly SKIPPED = 'skipped';

  static readonly FINISHED = 'finished';

  private _loader: Loader;

  private _cutScene: MovieClip | null = null;

  private _skipButton: InteractiveObject | null = null;

  constructor() {
    super();
    this._loader = new Loader();
    this._loader.contentLoaderInfo.addEventListener(Event.INIT, this.handleInit);
    this.addChild(this._loader);
    this.addEventListener(Event.ADDED_TO_STAGE, this.handleAddedToStage);
    this.addEventListener(Event.REMOVED_FROM_STAGE, this.handleRemovedFromStage);
  }

  load(param1: string): void {
    const _loc2_ = new URLRequest(param1);
    this._loader.load(_loc2_);
  }

  private handleRemovedFromStage = (_param1: Event): void => {
    if (this._cutScene) {
      this._cutScene.gotoAndStop(1);
    }
  };

  private _play(): void {
    if (this._cutScene) {
      this._cutScene.gotoAndPlay(1);
      this.addEventListener(Event.ENTER_FRAME, this.handleEnterFrame);
      if (this._skipButton) {
        this.addChild(this._skipButton);
      }
    }
  }

  private handleInit = (_param1: Event): void => {
    this._loader.contentLoaderInfo.removeEventListener(Event.INIT, this.handleInit);
    if (this._loader.content) {
      if (this._loader.content instanceof MovieClip) {
        this._cutScene = this._loader.content;
        this._cutScene.stop();
        if (this.stage) {
          this._play();
        }
      }
    }
  };

  private handleEnterFrame = (_param1: Event): void => {
    if (this._cutScene!.totalFrames > 0) {
      if (this._cutScene!.currentFrame == this._cutScene!.totalFrames) {
        this.removeEventListener(Event.ENTER_FRAME, this.handleEnterFrame);
        this.dispatchEvent(new Event(CutScene.FINISHED));
      }
    }
  };

  private handleAddedToStage = (_param1: Event): void => {
    this._play();
  };

  private handleSkip = (_param1: MouseEvent): void => {
    this.removeEventListener(Event.ENTER_FRAME, this.handleEnterFrame);
    this.dispatchEvent(new Event(CutScene.SKIPPED));
  };

  get skipButton(): InteractiveObject | null {
    return this._skipButton;
  }

  set skipButton(param1: InteractiveObject) {
    if (this._skipButton) {
      this._skipButton.removeEventListener(MouseEvent.CLICK, this.handleSkip);
    }
    this._skipButton = param1;
    this._skipButton.addEventListener(MouseEvent.CLICK, this.handleSkip);
  }
}
