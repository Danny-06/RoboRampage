// com.miniclip.gameutils.gamemenus.BaseScreen
//
// Trap 20: the constructor calls initGFX and init, which subclasses override. Subclasses keep the fields those
// read without initialisers and set them, and handlers those use, in preSuper (docs/port-conventions.md).
import { as, implement } from '../../../../../flash/as3';
import { SimpleButton } from '../../../../../flash/display/SimpleButton';
import { Sprite } from '../../../../../flash/display/Sprite';
import { Event } from '../../../../../flash/events/Event';
import { KeyboardEvent } from '../../../../../flash/events/KeyboardEvent';
import { MouseEvent } from '../../../../../flash/events/MouseEvent';
import { IScreen } from './IScreen';
import type { ScreenContainer } from './ScreenContainer';

/** An ActionScript `Class` value that makes a display object. */
export type SpriteClass = new () => Sprite;

/** An ActionScript `Class` value (the music class is passed around and never constructed here). */
export type AnyClass = abstract new (...args: never[]) => unknown;

export class BaseScreen extends Sprite implements IScreen {
  protected _container: ScreenContainer;

  protected _gfx: Sprite | null = null;

  protected _musicClass: AnyClass | null = null;

  constructor(
    param1: ScreenContainer | null,
    param2: SpriteClass | null = null,
    param3: AnyClass | null = null,
  ) {
    super();
    if (!param1) {
      // eslint-disable-next-line @typescript-eslint/only-throw-error -- the original throws a String
      throw '[Screen]constructor. You must specify a container.';
    }
    this._container = param1;
    this._musicClass = param3;
    if (param2) {
      this._gfx = as(new param2(), Sprite);
      this.initGFX();
      this.addChild(this._gfx!);
    }
    if (this._container.stage) {
      this.handleContainerAddedToStage(null);
    } else {
      this._container.addEventListener(Event.ADDED_TO_STAGE, this.handleContainerAddedToStage);
    }
  }

  show(): void {
    this._container.stage!.addEventListener(KeyboardEvent.KEY_UP, this.handleKeyPress, false, 0, true);
  }

  hide(): void {
    this._container.stage!.removeEventListener(KeyboardEvent.KEY_UP, this.handleKeyPress);
  }

  protected init(): void {}

  protected initGFX(): void {
    let _loc1_: SimpleButton | null;
    if (this._gfx) {
      _loc1_ = as(this._gfx.getChildByName('btnBack'), SimpleButton);
      if (_loc1_) {
        _loc1_.addEventListener(MouseEvent.CLICK, this.handleClickBack);
      }
    }
  }

  protected handleClickBack = (_param1: MouseEvent): void => {
    this._container.goToScreen('MainMenu');
  };

  protected onKeyPressed(_param1: KeyboardEvent | null = null): void {}

  private handleKeyPress = (param1: KeyboardEvent): void => {
    this.onKeyPressed(param1);
  };

  private handleContainerAddedToStage = (_param1: Event | null): void => {
    // As the original: removes the listener from itself, not from the container.
    this.removeEventListener(Event.ADDED_TO_STAGE, this.handleContainerAddedToStage);
    this.init();
  };
}
implement(BaseScreen, IScreen);
