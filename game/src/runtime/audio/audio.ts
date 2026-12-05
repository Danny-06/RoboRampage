// Web Audio for flash.media: the one AudioContext and Flash's sample window of each embedded sound.
import type { SoundChar } from '../timeline/format';
import { reportError } from '../errors';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let page: GainNode | null = null;
let pageGain = 1;

/** The context every sound plays in, created on first use. Browsers start it suspended until a user gesture. */
export function audioContext(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    page = ctx.createGain();
    page.gain.value = pageGain;
    master.connect(page);
    page.connect(ctx.destination);
  }
  return ctx;
}

/** The page's volume control (runtime/volume.ts, docs/deviations.md DV5): a gain after everything the game plays. */
export function setPageGain(gain: number): void {
  pageGain = gain;
  if (page) page.gain.value = gain;
}

/** Where every channel connects (SoundMixer's level). */
export function audioOut(): GainNode {
  audioContext();
  return master!;
}

/** Called from a user gesture (the player's first pointer or key event): lets the context play. */
export function unlockAudio(): void {
  if (ctx && ctx.state === 'suspended') void ctx.resume();
}

export function hasAudio(): boolean {
  return typeof AudioContext !== 'undefined';
}

/**
 * Flash plays `samples` samples starting `seek` samples into everything the MP3 frames decode to (`total`). A
 * decoder that reads a LAME header drops its `start` and `end` samples, so its output starts `start` samples
 * later; the window is then taken `start` earlier, and samples the decoder dropped are silence, as the encoder
 * wrote them (docs/asset-pipeline.md, "Sounds"). Returns null when the decoded length is neither.
 */
export function flashWindow(
  decodedLength: number,
  ch: Pick<SoundChar, 'seek' | 'samples' | 'total' | 'gapless'>,
): { from: number; lead: number } | null {
  if (decodedLength === ch.total) return { from: ch.seek, lead: 0 };
  if (ch.gapless && decodedLength === ch.total - ch.gapless[0] - ch.gapless[1]) {
    const from = ch.seek - ch.gapless[0];
    return from >= 0 ? { from, lead: 0 } : { from: 0, lead: -from };
  }
  return null;
}

/** Copies Flash's window of one decoded channel: out[lead + i] = decoded[from + i], silence elsewhere. */
export function copyWindow(
  decoded: Float32Array,
  samples: number,
  w: { from: number; lead: number },
): Float32Array<ArrayBuffer> {
  const out = new Float32Array(samples);
  const n = Math.max(0, Math.min(samples - w.lead, decoded.length - w.from));
  out.set(decoded.subarray(w.from, w.from + n), w.lead);
  return out;
}

/** Decodes an embedded sound's MP3 at its own rate and cuts Flash's window out of it. */
export async function decodeFlashSound(mp3: ArrayBuffer, ch: SoundChar, name: string): Promise<AudioBuffer> {
  const off = new OfflineAudioContext(ch.channels, 1, ch.rate);
  const decoded = await off.decodeAudioData(mp3);
  let w = flashWindow(decoded.length, ch);
  if (!w) {
    reportError(new Error(`${name}: decoded ${decoded.length} samples, expected ${ch.total}`), 'audio');
    w = { from: 0, lead: 0 };
  }
  const out = new AudioBuffer({
    length: Math.max(1, ch.samples),
    numberOfChannels: decoded.numberOfChannels,
    sampleRate: ch.rate,
  });
  for (let c = 0; c < decoded.numberOfChannels; c++)
    out.copyToChannel(copyWindow(decoded.getChannelData(c), out.length, w), c);
  return out;
}
