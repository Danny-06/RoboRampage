// com.miniclip.scrapattack.bonus.HealthBonusCommand
//
// The original sets _health before super(...); BonusCommand's constructor only stores its argument, so the order
// cannot be seen and the assignment comes after super() here.
import { SoundMessage } from '../../box2dgame/events/SoundMessage';
import { TextMessage } from '../../box2dgame/events/TextMessage';
import type { RoboMe } from '../actors/robome/RoboMe';
import { ScrapAttackAudio } from '../sound/ScrapAttackAudio';
import { BonusCommand } from './BonusCommand';

export class HealthBonusCommand extends BonusCommand {
  private _health: number;

  constructor(param1: RoboMe, param2: number) {
    super(param1);
    this._health = param2;
  }

  override execute(): void {
    this._target.restoreHealth(this._health);
    this._target.world.requestSoundEffect(ScrapAttackAudio.PICKED_UP_BONUS_11);
    this._target.world.requestMessage(
      new SoundMessage(SoundMessage.SOUND, 0, ScrapAttackAudio.VOICE_ENERGY_RESTORED, 0, 500),
    );
    this._target.world.requestMessage(new TextMessage(2, 'ENERGY RESTORED', ''));
  }
}
