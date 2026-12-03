// flash.media.SoundTransform: volume (0 to 1) and pan (−1 left to 1 right). The game sets volume only.
export class SoundTransform {
  volume: number;
  pan: number;
  constructor(vol = 1, panning = 0) {
    this.volume = vol;
    this.pan = panning;
  }
  /** @internal */
  _clone(): SoundTransform {
    return new SoundTransform(this.volume, this.pan);
  }
}
