// com.miniclip.scrapattack.screens.ScrapAttackMainMenu
//
// BaseScreen's constructor calls initGFX and init, which this class does not override, so its fields keep their
// initialisers. The handlers are arrow fields: initMenu runs on every show and adds the same functions again, which
// EventDispatcher ignores, as Flash does. The wallpaper and more-games buttons call navigateToURL for their
// miniclip.com pages, as in the original; in the port that opens nothing (a stub), and the page's additions take the
// two buttons over as DEBUG LEVEL and SETTINGS, without these handlers (docs/deviations.md DV7).
import { as, uint } from '../../../../../flash/as3';
import { Bitmap } from '../../../../../flash/display/Bitmap';
import { MovieClip } from '../../../../../flash/display/MovieClip';
import { SimpleButton } from '../../../../../flash/display/SimpleButton';
import { Sprite } from '../../../../../flash/display/Sprite';
import { Event } from '../../../../../flash/events/Event';
import { MouseEvent } from '../../../../../flash/events/MouseEvent';
import { navigateToURL } from '../../../../../flash/net/navigateToURL';
import { URLRequest } from '../../../../../flash/net/URLRequest';
import { TextField } from '../../../../../flash/text/TextField';
import { MainMenuScreen } from '../../../../assets/MainMenuScreen';
import { Main } from '../../../../Main';
import { MainMenu } from '../../gameutils/gamemenus/MainMenu';
import type { ScreenContainer } from '../../gameutils/gamemenus/ScreenContainer';
import { ScrapAttackAudio } from '../sound/ScrapAttackAudio';
import type { YoMeLoader } from '../utils/YoMeLoader';

export class ScrapAttackMainMenu extends MainMenu {
  private _scrapAttackAudio: ScrapAttackAudio;

  private _yomeLoader: YoMeLoader | null;

  private _robome: MovieClip | null = null;

  private _ship: Sprite | null = null;

  private _cycle = 0;

  private _playButtonClickCount = 0;

  constructor(param1: ScreenContainer, param2: ScrapAttackAudio, param3: YoMeLoader | null) {
    super(param1, MainMenuScreen);
    this._scrapAttackAudio = param2;
    this._yomeLoader = param3;
    this._playButtonClickCount = 0;
    Main.trackData('MainMenu');
  }

  override show(): void {
    super.show();
    this._scrapAttackAudio.play(ScrapAttackAudio.TITLE_THEME);
    this.initMenu();
  }

  private initMenu(): void {
    let _loc7_: Bitmap | null = null;
    const gfx = this._gfx!;
    this._robome = as(gfx.getChildByName('robome'), MovieClip)!;
    this._robome.gotoAndStop(1);
    this._robome.mouseEnabled = false;
    const _loc1_ = as(this._robome.getChildByName('yome'), MovieClip);
    if (_loc1_ != null && this._yomeLoader != null && this._yomeLoader.bitmap != null) {
      _loc7_ = new Bitmap(this._yomeLoader.bitmap.bitmapData);
      if (_loc7_ != null) {
        _loc7_.width = _loc1_.width / 2;
        _loc7_.height = _loc1_.height / 2;
        _loc7_.x -= _loc7_.width / 2;
        _loc7_.y -= _loc7_.height / 2;
        _loc1_.addChild(_loc7_);
      }
    }
    this._ship = as(gfx.getChildByName('dropship'), Sprite);
    const _loc2_ = as(gfx.getChildByName('btnPlayAnimation'), SimpleButton)!;
    _loc2_.addEventListener(MouseEvent.CLICK, this.handleClickPlayAnimation);
    const _loc3_ = as(gfx.getChildByName('btnCredits'), SimpleButton)!;
    _loc3_.addEventListener(MouseEvent.CLICK, this.handleClickCredits);
    const _loc4_ = as(gfx.getChildByName('btnPlayMoreGames'), SimpleButton)!;
    _loc4_.addEventListener(MouseEvent.CLICK, this.handleClickMoreGames);
    const _loc5_ = as(gfx.getChildByName('btnDownloadWallpapers'), SimpleButton)!;
    _loc5_.addEventListener(MouseEvent.CLICK, this.handleClickDownloads);
    const _loc6_ = as(
      as(this._ship!.getChildByName('mcVersion'), MovieClip)!.getChildByName('txtVersion'),
      TextField,
    );
    if (_loc6_) {
      _loc6_.text = Main.VERSION;
    }
    _loc6_!.x -= 20;
    this.addEventListener(Event.ENTER_FRAME, this.handleEnterFrame);
  }

  private handleEnterFrame = (_param1: Event): void => {
    let _loc2_ = NaN;
    const robome = this._robome!;
    if (robome.currentFrame == robome.totalFrames) {
      robome.stop();
      this._container.startGame();
      this.removeEventListener(Event.ENTER_FRAME, this.handleEnterFrame);
    } else {
      _loc2_ = Math.sin(this._cycle);
      if (robome.currentFrame < 72) {
        robome.y = -33 - _loc2_ * 3;
      }
      this._ship!.y = -33 - _loc2_ * 3;
      this._cycle += Math.PI / 48;
      if (this._cycle == Math.PI * 2) {
        this._cycle = 0;
      }
    }
  };

  private handleClickPlayAnimation = (_param1: MouseEvent): void => {
    const _loc2_ = this._playButtonClickCount == 0 ? 'PlayButton' : 'ReplayButton';
    Main.trackData(_loc2_);
    this._playButtonClickCount = uint(this._playButtonClickCount + 1);
    this._robome!.play();
    this._scrapAttackAudio.play(ScrapAttackAudio.PLAY);
  };

  private handleClickDownloads = (_param1: MouseEvent): void => {
    Main.trackData('WallpaperButton');
    navigateToURL(
      new URLRequest('http://www.miniclip.com/games/robo-rampage/en/RoboRampageWallpapers.zip'),
      '_blank',
    );
  };

  private handleClickCredits = (_param1: MouseEvent): void => {
    this._container.goToScreen('CreditsScreen');
  };

  private handleClickMoreGames = (_param1: MouseEvent): void => {
    const _loc2_ = new URLRequest('http://www.miniclip.com/');
    navigateToURL(_loc2_, '_blank');
  };
}
