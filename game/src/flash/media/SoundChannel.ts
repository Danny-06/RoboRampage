// flash.media.SoundChannel: one playing sound. stop(), position, soundTransform (API census).
//
// soundComplete is dispatched when the sound ends by itself (not after stop()), at the next tick with the input
// events (runtime/later.ts), not from inside the audio callback.
import { Event } from '../events/Event';
import { EventDispatcher } from '../events/EventDispatcher';
import {
  audioContext,
  audioOut,
  audioStarted,
  cancelWhenAudioStarts,
  whenAudioStarts,
} from '../../runtime/audio/audio';
import { queueForTick } from '../../runtime/later';
import { stub } from '../../runtime/stub';
import { SoundTransform } from './SoundTransform';

/** Channels playing now. Flash plays at most 32 at once; Sound.play returns null past that. */
let playing = 0;
export const MAX_CHANNELS = 32;
export function channelsPlaying(): number {
  return playing;
}

export class SoundChannel extends EventDispatcher {
  private _transform: SoundTransform;
  private _source: AudioBufferSourceNode | null = null;
  private _gain: GainNode | null = null;
  private _startedAt = 0;
  private readonly _startMs: number;
  private readonly _lengthMs: number;
  private _stoppedAt: number | null = null;
  /** The sound to start once the audio context exists (before the player's first gesture), or null. */
  private _pending: { buffer: AudioBuffer; plays: number } | null;

  /** @internal Sound.play makes channels. */
  constructor(buffer: AudioBuffer, startMs: number, plays: number, transform: SoundTransform | null) {
    super();
    this._transform = transform ? transform._clone() : new SoundTransform();
    this._startMs = startMs;
    this._lengthMs = buffer.duration * 1000;
    this._pending = { buffer, plays };
    // A channel counts from when it is made, as in Flash, also while it waits for the context.
    playing++;
    whenAudioStarts(this._begin);
  }

  /** Starts the sound in the audio context: at once, or at the player's first gesture (runtime/audio/audio.ts). */
  private _begin = (): void => {
    const pending = this._pending;
    if (!pending) return;
    this._pending = null;
    const { buffer, plays } = pending;
    const ctx = audioContext();
    this._gain = ctx.createGain();
    this._gain.connect(audioOut());
    this._applyTransform();
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(this._gain);
    const offset = Math.min(Math.max(0, this._startMs / 1000), buffer.duration);
    const once = buffer.duration - offset;
    if (plays > 1) {
      // Each repeat goes back to the start time, as Flash's loops do.
      src.loop = true;
      src.loopStart = offset;
      src.loopEnd = buffer.duration;
    }
    this._startedAt = ctx.currentTime;
    src.onended = () => this._ended(true);
    src.start(ctx.currentTime, offset, plays > 1 ? once * plays : undefined);
    this._source = src;
  };

  /** Playback position in milliseconds within the sound. */
  get position(): number {
    if (this._pending || !audioStarted()) return this._startMs;
    const ctx = audioContext();
    const end = this._stoppedAt ?? ctx.currentTime;
    const ms = this._startMs + (end - this._startedAt) * 1000;
    const span = this._lengthMs - this._startMs;
    return span > 0 && ms > this._lengthMs ? this._startMs + ((ms - this._startMs) % span) : ms;
  }

  get soundTransform(): SoundTransform {
    return this._transform._clone();
  }
  set soundTransform(t: SoundTransform) {
    this._transform = t._clone();
    this._applyTransform();
  }

  stop(): void {
    if (this._pending) {
      // Stopped before it could start: it never plays, and frees its channel.
      this._pending = null;
      cancelWhenAudioStarts(this._begin);
      playing--;
      return;
    }
    if (!this._source) return;
    this._ended(false);
  }

  private _applyTransform(): void {
    if (this._gain) this._gain.gain.value = Math.max(0, this._transform.volume);
    if (this._transform.pan !== 0) stub('SoundTransform.pan');
  }

  private _ended(natural: boolean): void {
    const src = this._source;
    if (!src) return;
    this._source = null;
    this._stoppedAt = audioContext().currentTime;
    playing--;
    src.onended = null;
    if (!natural) src.stop();
    src.disconnect();
    this._gain?.disconnect();
    if (natural) queueForTick(() => this.dispatchEvent(new Event(Event.SOUND_COMPLETE)), 'soundComplete');
  }
}
