// Flash's timeline on PixiJS: a MovieClip plays a sprite character's frames.
//
// Rules (Flash's display list, PLAN.md trap 8):
//   - A clip keeps its children by depth. Each frame's ops place, move, replace or remove them.
//   - A newly placed sprite starts at its first frame and advances one frame per tick, in step with its parent.
//   - A clip loops unless stopped. A frame whose frame script calls stop() stops it (when scripts are on).
//   - clipDepth: the object at depth d masks depths d+1 .. clipDepth and is not drawn itself.
//   - Going backwards rebuilds from the first frame.
import { Container } from 'pixi.js';
import type { Glow, Matrix6, PlaceOp, SpriteChar, ColorTransform8 } from './format';
import { MorphShape, type SwfLibrary } from './library';

interface Layer {
  obj: Container;
  char: number;
  m?: Matrix6;
  cx?: ColorTransform8;
  clip?: number;
  ratio?: number;
  blend?: number;
  filters?: Glow[];
  name?: string;
}

export class MovieClip extends Container {
  /** Current frame, counted from 0 (Flash's currentFrame is this + 1). */
  frame = -1;
  playing = true;
  private readonly def: SpriteChar;
  private readonly layers = new Map<number, Layer>();
  private readonly stops: Set<number>;

  constructor(
    private readonly lib: SwfLibrary,
    readonly charId: number,
  ) {
    super();
    const ch = lib.char(charId);
    if (ch.t !== 'sprite') throw new Error(`character ${charId} is not a sprite`);
    this.def = ch;
    this.stops = new Set(ch.stop ?? []);
    this.gotoFrame(0);
  }

  get totalFrames(): number {
    return this.def.frames.length;
  }

  /** The child placed with this instance name, if any. */
  child(name: string): Container | undefined {
    for (const l of this.layers.values()) if (l.name === name) return l.obj;
    return undefined;
  }

  /** One tick: the existing child clips advance, then this clip moves to its next frame. */
  tick(): void {
    for (const l of this.layers.values()) if (l.obj instanceof MovieClip) l.obj.tick();
    if (this.playing && this.totalFrames > 1) {
      this.gotoFrame(this.frame + 1 >= this.totalFrames ? 0 : this.frame + 1);
    }
  }

  gotoFrame(n: number): void {
    if (n < 0 || n >= this.totalFrames) throw new Error(`frame ${n + 1} of ${this.totalFrames}`);
    if (n === this.frame) return;
    if (n < this.frame) {
      for (const l of this.layers.values()) l.obj.destroy({ children: true });
      this.layers.clear();
      this.frame = -1;
    }
    for (let f = this.frame + 1; f <= n; f++) this.applyFrame(f);
    this.frame = n;
    this.relayout();
    if (this.lib.scripts && this.stops.has(n)) this.playing = false;
  }

  private applyFrame(f: number): void {
    for (const op of this.def.frames[f] ?? []) {
      if ('remove' in op) {
        const l = this.layers.get(op.remove);
        if (l) {
          l.obj.destroy({ children: true });
          this.layers.delete(op.remove);
        }
        continue;
      }
      this.place(op);
    }
  }

  private place(op: PlaceOp): void {
    let l = this.layers.get(op.place);
    if (!op.move || !l) {
      // A new placement: everything not given takes its default.
      if (op.char === undefined) {
        if (l) throw new Error(`sprite ${this.charId}: placement at depth ${op.place} without a character`);
        return; // a move at an empty depth does nothing
      }
      if (l) l.obj.destroy({ children: true });
      l = { obj: this.lib.create(op.char), char: op.char };
      this.layers.set(op.place, l);
    } else if (op.char !== undefined && op.char !== l.char) {
      // Replace: the new character keeps the depth's matrix, colour transform and so on.
      l.obj.destroy({ children: true });
      l.obj = this.lib.create(op.char);
      l.char = op.char;
    }
    if (op.m) l.m = op.m;
    if (op.cx) l.cx = op.cx;
    if (op.clip !== undefined) l.clip = op.clip;
    if (op.ratio !== undefined) l.ratio = op.ratio;
    if (op.blend !== undefined) l.blend = op.blend;
    if (op.filters) l.filters = op.filters;
    if (op.name !== undefined) l.name = op.name;
    this.lib.style(l.obj, l.m, l.cx, l.blend, l.filters);
    if (l.obj instanceof MorphShape) l.obj.setRatio(l.ratio ?? 0);
    if (l.name !== undefined) l.obj.label = l.name;
  }

  /** Children in depth order; a clipping layer becomes the mask of a group holding the layers it clips. */
  private relayout(): void {
    for (const c of this.removeChildren()) {
      if (c.label === '__mask_group') {
        c.mask = null;
        c.removeChildren();
        c.destroy();
      }
    }
    const depths = [...this.layers.keys()].sort((a, b) => a - b);
    for (let i = 0; i < depths.length; i++) {
      const l = this.layers.get(depths[i])!;
      if (l.clip === undefined) {
        this.addChild(l.obj);
        continue;
      }
      if (this.lib.disabled.has('mask')) {
        // Diagnostics: the mask is hidden and the layers it clips are drawn unclipped.
        l.obj.visible = false;
        this.addChild(l.obj);
        continue;
      }
      const group = new Container({ label: '__mask_group' });
      this.addChild(l.obj);
      while (i + 1 < depths.length && depths[i + 1] <= l.clip)
        group.addChild(this.layers.get(depths[++i])!.obj);
      group.mask = l.obj;
      this.addChild(group);
      this.lib.stats.masks++;
    }
  }
}
