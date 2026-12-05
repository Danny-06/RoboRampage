// com.miniclip.scrapattack.sound.SoundEntity
import { ArgumentError } from '../../../../../flash/errors';
import type { Sound } from '../../../../../flash/media/Sound';
import type { SoundProperties } from './SoundProperties';

export class SoundEntity {
  private _sound: Sound;

  private _properties: SoundProperties | null;

  constructor(param1: Sound | null, param2: SoundProperties | null) {
    if (param1 == null) {
      throw new ArgumentError('Sound has to be instantiated!');
    }
    this._sound = param1;
    this._properties = param2;
  }

  get sound(): Sound {
    return this._sound;
  }

  get properties(): SoundProperties | null {
    return this._properties;
  }
}
