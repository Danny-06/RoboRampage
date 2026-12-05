// com.miniclip.gameutils.gamemenus.MainMenu
//
// Trap 20: BaseScreen's constructor calls initGFX, which this class overrides; the button fields it sets have no
// initialisers, and handleClick, which it registers, is made in preSuper so it exists by then.
import { as, preSuper } from '../../../../../flash/as3';
import { SimpleButton } from '../../../../../flash/display/SimpleButton';
import { MouseEvent } from '../../../../../flash/events/MouseEvent';
import { navigateToURL } from '../../../../../flash/net/navigateToURL';
import { URLRequest } from '../../../../../flash/net/URLRequest';
import { BaseScreen, type AnyClass, type SpriteClass } from './BaseScreen';
import { MainMenuGfx } from './gfx/MainMenuGfx';
import type { ScreenContainer } from './ScreenContainer';

export class MainMenu extends BaseScreen {
  private _btnPlay!: SimpleButton | null;

  private _btnRestart!: SimpleButton | null;

  private _btnContinue!: SimpleButton | null;

  private _btnSelectLevel!: SimpleButton | null;

  private _btnHighscores!: SimpleButton | null;

  private _btnInstructions!: SimpleButton | null;

  private _btnMiniclip!: SimpleButton | null;

  private _btnMoreGames!: SimpleButton | null;

  private _btnWebmaster!: SimpleButton | null;

  private handleClick!: (param1: MouseEvent) => void;

  constructor(param1: ScreenContainer, param2: SpriteClass | null = null, param3: AnyClass | null = null) {
    preSuper(new.target, (self) => {
      // ActionScript's defaults, before initGFX sets them.
      self._btnPlay = self._btnRestart = self._btnContinue = self._btnSelectLevel = null;
      self._btnHighscores = self._btnInstructions = self._btnMiniclip = self._btnMoreGames = null;
      self._btnWebmaster = null;
      self.handleClick = (e) => self.onClick(e);
    });
    if (!param2) {
      param2 = MainMenuGfx;
    }
    super(param1, param2, param3);
  }

  protected override initGFX(): void {
    super.initGFX();
    if (this._gfx) {
      this._btnPlay = as(this._gfx.getChildByName('btnPlay'), SimpleButton);
      if (this._btnPlay) {
        this._btnPlay.addEventListener(MouseEvent.CLICK, this.handleClick, false, 0, true);
      }
      this._btnRestart = as(this._gfx.getChildByName('btnRestart'), SimpleButton);
      if (this._btnRestart) {
        this._btnRestart.addEventListener(MouseEvent.CLICK, this.handleClick, false, 0, true);
      }
      this._btnContinue = as(this._gfx.getChildByName('btnContinue'), SimpleButton);
      if (this._btnContinue) {
        this._btnContinue.addEventListener(MouseEvent.CLICK, this.handleClick, false, 0, true);
      }
      this._btnSelectLevel = as(this._gfx.getChildByName('btnSelectLevel'), SimpleButton);
      if (this._btnSelectLevel) {
        this._btnSelectLevel.addEventListener(MouseEvent.CLICK, this.handleClick, false, 0, true);
      }
      this._btnHighscores = as(this._gfx.getChildByName('btnHighscores'), SimpleButton);
      if (this._btnHighscores) {
        this._btnHighscores.addEventListener(MouseEvent.CLICK, this.handleClick, false, 0, true);
      }
      this._btnMiniclip = as(this._gfx.getChildByName('btnMiniclip'), SimpleButton);
      if (this._btnMiniclip) {
        this._btnMiniclip.addEventListener(MouseEvent.CLICK, this.handleClick, false, 0, true);
      }
      this._btnMoreGames = as(this._gfx.getChildByName('btnMoreGames'), SimpleButton);
      if (this._btnMoreGames) {
        this._btnMoreGames.addEventListener(MouseEvent.CLICK, this.handleClick, false, 0, true);
      }
      this._btnInstructions = as(this._gfx.getChildByName('btnInstructions'), SimpleButton);
      if (this._btnInstructions) {
        this._btnInstructions.addEventListener(MouseEvent.CLICK, this.handleClick, false, 0, true);
      }
      this._btnWebmaster = as(this._gfx.getChildByName('btnWebmaster'), SimpleButton);
      if (this._btnWebmaster) {
        this._btnWebmaster.addEventListener(MouseEvent.CLICK, this.handleClick, false, 0, true);
      }
    }
  }

  /** The original's handleClick (the listener is the closure made in preSuper). */
  private onClick(param1: MouseEvent): void {
    const _loc2_ = as(param1.target, SimpleButton);
    switch (_loc2_!.name) {
      case 'btnInstructions':
        this._container.goToScreen('Instructions');
        break;
      case 'btnRestart':
      case 'btnPlay':
        this._container.startGame();
        break;
      case 'btnContinue':
        this._container.continueGame();
        break;
      case 'btnSelectLevel':
        this._container.goToScreen('LevelSelector');
        break;
      case 'btnMiniclip':
      case 'btnMoreGames':
        navigateToURL(new URLRequest('http://www.miniclip.com/'), '_blank');
        break;
      case 'btnWebmaster':
        navigateToURL(
          new URLRequest(
            'http://www.miniclip.com/games/' + this._container.gameInfo!.shortName + '/en/webmaster.php',
          ),
          '_blank',
        );
        break;
      case 'btnHighscores':
        this._container.showHighscores();
    }
  }
}
