// Main: the document class (top-level package). main.ts loads the main SWF and adds an instance to the stage.
//
// The original ends with `import assets.audio.TitleTheme; TitleTheme;`, a top-level statement that only makes the
// compiler keep that class; the asset registry has every library class, so nothing replaces it.
// absoluteURI("") and the two Facebook checks only decide which avatar to load, which the standalone path skips.
import { StageScaleMode } from '../flash/display/constants';
import { Event } from '../flash/events/Event';
import { Capabilities } from '../flash/system/Capabilities';
import { absoluteURI } from '../services/absoluteURI';
import { MiniclipGameManager } from '../services/MiniclipGameManager';
import { CreditsScreen } from './assets/CreditsScreen';
import { GameOverScreen } from './assets/GameOverScreen';
import { LoadingScreen } from './assets/LoadingScreen';
import { BaseScreen } from './com/miniclip/gameutils/gamemenus/BaseScreen';
import { Highscores } from './com/miniclip/gameutils/gamemenus/Highscores';
import { ScreenContainer } from './com/miniclip/gameutils/gamemenus/ScreenContainer';
import { ScrapAttackGameOver } from './com/miniclip/scrapattack/screens/ScrapAttackGameOver';
import { ScrapAttackGameScreen } from './com/miniclip/scrapattack/screens/ScrapAttackGameScreen';
import { ScrapAttackMainMenu } from './com/miniclip/scrapattack/screens/ScrapAttackMainMenu';
import { TopLayerClass } from './com/miniclip/scrapattack/screens/TopLayerClass';
import { ScrapAttackAudio } from './com/miniclip/scrapattack/sound/ScrapAttackAudio';
import { YoMeLoader } from './com/miniclip/scrapattack/utils/YoMeLoader';
// Linked to the dropship symbol (no code names it): registered before assets.swf loads, as Flash links it.
import './splashscreen_fla/DropShip_6';

export class Main extends ScreenContainer {
  static readonly VERSION = 'v1.0.9';

  private _scrapAttackAudio: ScrapAttackAudio | null = null;

  private _wavesURL: string | null = null;

  constructor() {
    super();
    this.gameInfo!.shortName = 'robo-rampage';
    this._backgroundColor = 0;
  }

  static trackData(param1: string, param2: object | null = null): void {
    MiniclipGameManager.services.trackData('Miniclip/Games/RoboRampage/' + param1 + '/', '', param2, false);
  }

  protected override init(): void {
    let _loc4_: YoMeLoader | null = null;
    this.stage!.scaleMode = StageScaleMode.NO_SCALE;
    this._wavesURL = 'assets/waves.json';
    if (this.getFlashVars().wave) {
      this._wavesURL = this.getFlashVars().wave;
    }
    this._scrapAttackAudio = new ScrapAttackAudio();
    const _loc1_ = absoluteURI('');
    const _loc2_ = _loc1_.indexOf('http://facebook.beta.cms.miniclip.com/') != -1;
    const _loc3_ = _loc1_.indexOf('http://apps.fb.miniclip.com/') != -1;
    if (Capabilities.playerType != 'StandAlone') {
      _loc4_ = new YoMeLoader(this.stage);
      _loc4_.addEventListener(Event.COMPLETE, this.handleYoMeLoaded);
      if (MiniclipGameManager.player.isAlreadyLoggedIn() && _loc3_ == false && _loc2_ == false) {
        _loc4_.load(Number(MiniclipGameManager.services.userDetails!.id));
      } else {
        _loc4_.load(1);
      }
    }
    const _loc5_ = new TopLayerClass(this._scrapAttackAudio);
    this._topLayer = _loc5_;
    this.addChild(this._topLayer);
    this.addScreen('LoadingScreen', new BaseScreen(this, LoadingScreen));
    this.addScreen('MainMenu', new ScrapAttackMainMenu(this, this._scrapAttackAudio, _loc4_));
    this.addScreen('CreditsScreen', new BaseScreen(this, CreditsScreen));
    this.addScreen('Highscores', new Highscores(this, LoadingScreen));
    this.addScreen('GameOver', new ScrapAttackGameOver(this, this._scrapAttackAudio, GameOverScreen));
    if (Capabilities.playerType != 'StandAlone') {
      this.showScreen('LoadingScreen');
    } else {
      this.addScreen(
        'GameScreen',
        new ScrapAttackGameScreen(this, this._scrapAttackAudio, _loc4_, this._wavesURL),
      );
      this.showScreen('MainMenu');
    }
  }

  override showScreen(param1: string): void {
    super.showScreen(param1);
    if (param1 == 'GameScreen') {
      this._topLayer!.miniclipButtonEnabled = false;
    } else {
      this._topLayer!.miniclipButtonEnabled = true;
    }
  }

  private handleYoMeLoaded = (param1: Event): void => {
    const _loc2_ = param1.target instanceof YoMeLoader ? param1.target : null;
    this.addScreen(
      'GameScreen',
      new ScrapAttackGameScreen(this, this._scrapAttackAudio!, _loc2_, this._wavesURL!),
    );
    this.showScreen('MainMenu');
  };

  private getFlashVars(): Record<string, string> {
    if (!this.stage) {
      return {};
    }
    return this.stage.loaderInfo.parameters;
  }
}
