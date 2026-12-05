// com.miniclip.scrapattack.sound.SoundLoader
import { as } from '../../../../../flash/as3';
import { ErrorEvent } from '../../../../../flash/events/ErrorEvent';
import { Event } from '../../../../../flash/events/Event';
import { EventDispatcher } from '../../../../../flash/events/EventDispatcher';
import { IOErrorEvent } from '../../../../../flash/events/IOErrorEvent';
import { Sound } from '../../../../../flash/media/Sound';
import { ClassUtil } from '../utils/ClassUtil';
import { SoundEntity } from './SoundEntity';
import type { SoundProperties } from './SoundProperties';

export class SoundLoader extends EventDispatcher {
  private _properties: SoundProperties;

  private _sound: Sound | null = null;

  private _soundEntity: SoundEntity | null = null;

  constructor(param1: SoundProperties) {
    super();
    this._properties = param1;
  }

  load(): void {
    this._sound = new Sound();
    this._sound.addEventListener(Event.COMPLETE, this.handleSoundLoaded);
    this._sound.addEventListener(IOErrorEvent.IO_ERROR, this.handleError);
    this._sound.addEventListener(ErrorEvent.ERROR, this.handleError, true);
    this.loadFromLibrary();
  }

  private loadFromLibrary(): void {
    this._sound = as(ClassUtil.getInstance(this._properties.className!), Sound);
    if (this._sound != null) {
      this._soundEntity = new SoundEntity(this._sound, this._properties);
      this.dispatchEvent(new Event(Event.COMPLETE));
      return;
    }
    this.dispatchEvent(new ErrorEvent(ErrorEvent.ERROR));
  }

  private handleSoundLoaded = (_param1: Event): void => {
    this._soundEntity = new SoundEntity(this._sound, this._properties);
    this.dispatchEvent(new Event(Event.COMPLETE));
  };

  private handleError = (_param1: Event): void => {
    this.loadFromLibrary();
  };

  get soundEntity(): SoundEntity | null {
    return this._soundEntity;
  }

  get properties(): SoundProperties {
    return this._properties;
  }
}
