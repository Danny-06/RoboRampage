// com.miniclip.scrapattack.sound.SoundPlaying
import { Event } from '../../../../../flash/events/Event';
import { EventDispatcher } from '../../../../../flash/events/EventDispatcher';
import type { SoundChannel } from '../../../../../flash/media/SoundChannel';
import type { SoundEntity } from './SoundEntity';

export class SoundPlaying extends EventDispatcher {
  private _soundEntity: SoundEntity;

  private _soundChannel: SoundChannel | null = null;

  private _isPlaying = false;

  constructor(param1: SoundEntity, param2: SoundChannel) {
    super();
    this._soundEntity = param1;
    this.setSoundChannel(param2);
    this._soundChannel!.addEventListener(Event.SOUND_COMPLETE, this.handleSoundComplete, false, 0, true);
    this._isPlaying = true;
  }

  stop(): void {
    this._soundChannel!.stop();
    this._soundChannel!.removeEventListener(Event.SOUND_COMPLETE, this.handleSoundComplete);
    this._isPlaying = false;
  }

  private handleSoundComplete = (_param1: Event): void => {
    this.stop();
    this.dispatchEvent(new Event(Event.COMPLETE));
  };

  get isPlaying(): boolean {
    return this._isPlaying;
  }

  set volume(param1: number) {
    const _loc2_ = this._soundChannel!.soundTransform;
    _loc2_.volume = param1;
    this._soundChannel!.soundTransform = _loc2_;
  }

  get volume(): number {
    return this._soundChannel!.soundTransform.volume;
  }

  setSoundChannel(param1: SoundChannel): void {
    this._soundChannel = param1;
  }

  get soundEntity(): SoundEntity {
    return this._soundEntity;
  }

  getSoundChannel(): SoundChannel | null {
    return this._soundChannel;
  }
}
