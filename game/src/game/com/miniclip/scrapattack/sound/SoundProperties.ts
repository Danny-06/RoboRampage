// com.miniclip.scrapattack.sound.SoundProperties
export class SoundProperties {
  private _name: string | null;

  private _className: string | null;

  private _volume: number = NaN;

  private _loop = false;

  private _position: number = NaN;

  constructor(param1: string | null, param2: string | null, param3 = 1, param4 = false, param5 = 0) {
    this._name = param1;
    this._className = param2;
    this._volume = param3;
    this._loop = param4;
    this._position = param5;
  }

  get name(): string | null {
    return this._name;
  }

  get className(): string | null {
    return this._className;
  }

  get volume(): number {
    return this._volume;
  }

  get loop(): boolean {
    return this._loop;
  }

  get position(): number {
    return this._position;
  }
}
