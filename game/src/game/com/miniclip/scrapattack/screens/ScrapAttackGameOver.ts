// com.miniclip.scrapattack.screens.ScrapAttackGameOver
// BaseScreen's constructor calls initGFX and init, which this class does not override: `_scrapAttackAudio` can be
// set after super(...).
import type { KeyboardEvent } from '../../../../../flash/events/KeyboardEvent';
import type { AnyClass, SpriteClass } from '../../gameutils/gamemenus/BaseScreen';
import { GameOver } from '../../gameutils/gamemenus/GameOver';
import type { ScreenContainer } from '../../gameutils/gamemenus/ScreenContainer';
import { ScrapAttackAudio } from '../sound/ScrapAttackAudio';

export class ScrapAttackGameOver extends GameOver {
  private _scrapAttackAudio: ScrapAttackAudio;

  constructor(
    param1: ScreenContainer,
    param2: ScrapAttackAudio,
    param3: SpriteClass | null = null,
    param4: AnyClass | null = null,
  ) {
    super(param1, param3, param4);
    this._scrapAttackAudio = param2;
  }

  override show(): void {
    super.show();
    this._scrapAttackAudio.play(ScrapAttackAudio.GAME_OVER_THEME);
  }

  protected override onKeyPressed(param1: KeyboardEvent | null = null): void {
    super.onKeyPressed(param1);
    this._container.goToScreen('MainMenu');
  }
}
