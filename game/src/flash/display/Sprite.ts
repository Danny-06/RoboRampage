// flash.display.Sprite: a container with its own drawing (graphics, below the children).
//
// A Sprite subclass linked to a library symbol gets the symbol's first frame as its children when constructed
// (a Sprite has no timeline to play; timelineLinks.ts).
import type { Container } from 'pixi.js';
import { DisplayObjectContainer } from './DisplayObjectContainer';
import { Graphics } from './Graphics';
import { linkedTimeline, nameChild, type LayerState } from './timelineLinks';
import type { Rectangle } from '../geom/Rectangle';

export class Sprite extends DisplayObjectContainer {
  private _graphics: Graphics | null = null;
  buttonMode = false;
  useHandCursor = true;
  hitArea: Sprite | null = null;

  constructor() {
    super();
    if (this._ownsTimeline()) return; // MovieClip attaches the whole timeline itself
    const link = linkedTimeline(new.target, Sprite);
    if (!link) return;
    const placed = new Map<number, LayerState>();
    for (const op of link.def.frames[0] ?? []) {
      if ('remove' in op) placed.delete(op.remove);
      else if (op.char !== undefined) placed.set(op.place, { ...op, char: op.char, bornAt: 0 });
    }
    for (const [, s] of [...placed].sort((a, b) => a[0] - b[0])) {
      const o = link.host.create(s.char);
      link.host.style(o, s);
      this.addChild(o);
      if (s.name !== undefined) nameChild(this, s.name, o);
    }
  }

  /** True for a class that plays a linked timeline itself (MovieClip). @internal */
  protected _ownsTimeline(): boolean {
    return false;
  }

  get graphics(): Graphics {
    if (!this._graphics) {
      this._graphics = new Graphics();
      this._syncViews();
    }
    return this._graphics;
  }

  /** @internal */
  protected override _beforeChildViews(host: Container): void {
    if (this._graphics) host.addChild(this._graphics._view);
  }

  /** @internal */
  override _ownBounds(): Rectangle | null {
    return this._graphics ? this._graphics._bounds() : null;
  }
}
