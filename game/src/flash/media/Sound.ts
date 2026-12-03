// flash.media.Sound: the game only plays sounds embedded in its SWFs (asset classes made by the registry), so a
// Sound holds a decoded buffer (runtime/audio/audio.ts) and play() starts a channel. Loading from a URL is not
// used by the game (SoundLoader falls back to the library at once) and is a stub.
//
// loops: Flash calls it the number of times the sound loops back to the start time. Here it is taken as the
// number of plays, 0 counting as 1 (assumed; the game passes only 0 and 16777215, where it makes no difference).
import { EventDispatcher } from '../events/EventDispatcher';
import { hasAudio } from '../../runtime/audio/audio';
import { initLinkedAsset } from '../../runtime/registry';
import { stub } from '../../runtime/stub';
import { channelsPlaying, MAX_CHANNELS, SoundChannel } from './SoundChannel';
import type { SoundTransform } from './SoundTransform';

export class Sound extends EventDispatcher {
  /** The decoded samples, set by an embedded sound's class. @internal */
  _buffer: AudioBuffer | null = null;

  constructor(stream: unknown = null, _context: unknown = null) {
    super();
    if (stream !== null) stub('Sound(URLRequest)');
    initLinkedAsset(this, new.target, Sound); // an embedded sound's class: its samples
  }

  /** Length in milliseconds. */
  get length(): number {
    return this._buffer ? this._buffer.duration * 1000 : 0;
  }

  /** Starts the sound; null when it cannot play (no audio, no samples, or 32 channels already playing). */
  play(startTime = 0, loops = 0, sndTransform: SoundTransform | null = null): SoundChannel | null {
    if (!this._buffer || !hasAudio() || channelsPlaying() >= MAX_CHANNELS) return null;
    return new SoundChannel(this._buffer, startTime, Math.max(1, Math.trunc(loops)), sndTransform);
  }

  load(_stream: unknown, _context: unknown = null): void {
    stub('Sound.load');
  }
}
