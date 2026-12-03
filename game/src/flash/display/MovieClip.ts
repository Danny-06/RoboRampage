// flash.display.MovieClip with the timeline player (PLAN.md trap 8, docs/architecture.md "Flash's frame sequence").
//
//   - Frames count from 1 (currentFrame); the timeline's frame lists count from 0 (`_frame`).
//   - A clip with a timeline builds its first frame when it is constructed, so a symbol class can reach its
//     placed children right after super() (timelineLinks.ts).
//   - Each tick: every playing clip on the stage moves its playhead (`advanceTree`), enterFrame is broadcast,
//     then the frames are built (`constructTree`): children placed, moved, replaced and removed. Then frame
//     scripts (runtime/player.ts).
//   - A child created during the tick starts at its first frame and moves on from the next tick.
//   - Going back (a loop, or gotoAndStop to an earlier frame) keeps every child that the target frame also has
//     (same depth, same character, placed by the same tag) and removes or creates the others.
//   - A child whose transform was set by code is no longer moved by the timeline.
//   - clipDepth: the object at depth d masks depths d+1 … clipDepth and is not drawn itself.
import { ArgumentError } from '../errors';
import type { FrameOp, PlaceOp, SpriteChar } from '../../runtime/timeline/format';
import type { DisplayObject } from './DisplayObject';
import { DisplayObjectContainer } from './DisplayObjectContainer';
import { Sprite } from './Sprite';
import { linkedTimeline, nameChild, unnameChild, type LayerState, type TimelineHost } from './timelineLinks';

export type { LayerState, TimelineHost } from './timelineLinks';

let tickStamp = 0;
/**
 * Marks the start of a tick. A clip created during the tick shows its first frame at the tick's render and moves
 * on from the next tick. @internal
 */
export function nextTickStamp(): void {
  tickStamp++;
}

/** Step 3 of the tick: every playing clip in the tree under `root` moves its playhead. @internal */
export function advanceTree(root: DisplayObject): void {
  if (root instanceof MovieClip) root._advance();
  if (root instanceof DisplayObjectContainer) for (const c of root._children.slice()) advanceTree(c);
}

/** Step 5 of the tick: every clip in the tree under `root` builds the frame its playhead is on. @internal */
export function constructTree(root: DisplayObject): void {
  if (root instanceof MovieClip) root._construct();
  if (root instanceof DisplayObjectContainer) for (const c of root._children.slice()) constructTree(c);
}

export class MovieClip extends Sprite {
  /** @internal */
  _def: SpriteChar | null = null;
  /** @internal */
  _host: TimelineHost | null = null;
  /** Playhead, from 0. @internal */
  _frame = 0;
  /** Frame the children are built for, from 0; −1 before the first. @internal */
  _built = -1;
  private _playing = true;
  private _stops: Set<number> | null = null;
  private _layers = new Map<number, { obj: DisplayObject; state: LayerState }>();
  private _born = -1;
  enabled = true;

  constructor() {
    super();
    // An instance of a class linked to a library symbol gets the symbol's timeline. Here at the end, after this
    // class's field initialisers, which would otherwise undo it.
    const link = linkedTimeline(new.target, MovieClip);
    if (link) this._attachTimeline(link.host, link.def);
  }

  /** @internal */
  protected override _ownsTimeline(): boolean {
    return true;
  }

  /** Gives the clip a timeline and builds its first frame. Called by the library for symbol instances. @internal */
  _attachTimeline(host: TimelineHost, def: SpriteChar): void {
    this._host = host;
    this._def = def;
    this._stops = def.stop?.length ? new Set(def.stop) : null;
    this._frame = 0;
    this._born = tickStamp;
    this._build();
  }

  get currentFrame(): number {
    return this._frame + 1;
  }
  get totalFrames(): number {
    return this._def ? this._def.frames.length : 1;
  }
  get framesLoaded(): number {
    return this.totalFrames;
  }
  get isPlaying(): boolean {
    return this._playing;
  }
  /** The label of the current frame, or of the closest labelled frame before it; null if none. */
  get currentLabel(): string | null {
    let best: string | null = null;
    let bestFrame = -1;
    for (const [name, f] of Object.entries(this._def?.labels ?? {})) {
      if (f <= this._frame && f > bestFrame) {
        best = name;
        bestFrame = f;
      }
    }
    return best;
  }

  play(): void {
    this._playing = true;
  }
  stop(): void {
    this._playing = false;
  }
  gotoAndStop(frame: number | string): void {
    this._playing = false;
    this._goto(frame);
  }
  gotoAndPlay(frame: number | string): void {
    this._playing = true;
    this._goto(frame);
  }
  nextFrame(): void {
    this.gotoAndStop(Math.min(this._frame + 2, this.totalFrames));
  }
  prevFrame(): void {
    this.gotoAndStop(Math.max(this._frame, 1));
  }

  private _goto(frame: number | string): void {
    let f: number;
    if (typeof frame === 'string') {
      const at = this._def?.labels[frame];
      if (at === undefined) {
        const n = Number(frame);
        if (!Number.isFinite(n)) throw new ArgumentError(`Frame label ${frame} not found in scene.`);
        f = Math.trunc(n) - 1;
      } else f = at;
    } else f = Math.trunc(frame) - 1;
    this._frame = Math.max(0, Math.min(this.totalFrames - 1, f));
    this._build();
  }

  // --- the tick (runtime/player.ts calls these on the clips on the stage) -----------------------------------------

  /** Moves the playhead, unless the clip was created during this tick (advanceTree). @internal */
  _advance(): void {
    if (this._born === tickStamp) return;
    if (this._playing && this._def && this._def.frames.length > 1) {
      this._frame = this._frame + 1 >= this._def.frames.length ? 0 : this._frame + 1;
    }
  }

  /** Builds the frame the playhead is on (constructTree). @internal */
  _construct(): void {
    this._build();
  }

  private _build(): void {
    const def = this._def;
    if (!def || this._built === this._frame) return;
    const target = this._frame;
    if (target < this._built) this._rebuildTo(target);
    else for (let f = this._built + 1; f <= target; f++) this._applyFrame(def.frames[f] ?? [], f);
    this._built = target;
    if (this._host?.scripts && this._stops?.has(target)) this._playing = false;
  }

  private _applyFrame(ops: FrameOp[], f: number): void {
    for (const op of ops) {
      if ('remove' in op) {
        const l = this._layers.get(op.remove);
        if (l) {
          this._layers.delete(op.remove);
          if (l.obj._parent === this) this.removeChild(l.obj);
          this._unname(l);
        }
        continue;
      }
      this._place(op, f);
    }
  }

  private _place(op: PlaceOp, f: number): void {
    const l = this._layers.get(op.place);
    if (!op.move || !l) {
      if (op.char === undefined) return; // a move at an empty depth does nothing
      if (l) this._drop(op.place, l);
      const state: LayerState = { char: op.char, bornAt: f };
      mergePlace(state, op);
      this._create(op.place, state);
      return;
    }
    if (op.char !== undefined && op.char !== l.state.char) {
      // Replace: a new object that keeps the depth's other properties.
      const state: LayerState = { ...l.state, char: op.char, bornAt: f };
      mergePlace(state, op);
      this._drop(op.place, l);
      this._create(op.place, state);
      return;
    }
    mergePlace(l.state, op);
    this._host!.style(l.obj, l.state);
    this._name(l);
  }

  private _create(depth: number, state: LayerState): void {
    const host = this._host!;
    const obj = host.create(state.char);
    host.style(obj, state);
    const l = { obj, state };
    this._layers.set(depth, l);
    this._insert(obj, this._indexForDepth(depth), depth);
    this._name(l);
  }

  private _drop(depth: number, l: { obj: DisplayObject; state: LayerState }): void {
    this._layers.delete(depth);
    if (l.obj._parent === this) this.removeChild(l.obj);
    this._unname(l);
  }

  /** Back to an earlier frame: the target frame's layers, keeping the objects it shares with the current one. */
  private _rebuildTo(target: number): void {
    const want = new Map<number, LayerState>();
    const frames = this._def!.frames;
    for (let f = 0; f <= target; f++) {
      for (const op of frames[f] ?? []) {
        if ('remove' in op) {
          want.delete(op.remove);
          continue;
        }
        const cur = want.get(op.place);
        if (!op.move || !cur) {
          if (op.char === undefined) continue;
          const s: LayerState = { char: op.char, bornAt: f };
          mergePlace(s, op);
          want.set(op.place, s);
        } else if (op.char !== undefined && op.char !== cur.char) {
          const s: LayerState = { ...cur, char: op.char, bornAt: f };
          mergePlace(s, op);
          want.set(op.place, s);
        } else mergePlace(cur, op);
      }
    }
    for (const [depth, l] of [...this._layers]) {
      const w = want.get(depth);
      if (w && w.char === l.state.char && w.bornAt === l.state.bornAt) {
        l.state = w;
        this._host!.style(l.obj, w);
        this._name(l);
      } else this._drop(depth, l);
    }
    for (const [depth, w] of [...want].sort((a, b) => a[0] - b[0])) {
      if (!this._layers.has(depth)) this._create(depth, w);
    }
  }

  private _name(l: { obj: DisplayObject; state: LayerState }): void {
    if (l.state.name !== undefined) nameChild(this, l.state.name, l.obj);
  }
  private _unname(l: { obj: DisplayObject; state: LayerState }): void {
    if (l.state.name !== undefined) unnameChild(this, l.state.name, l.obj);
  }

  /** The timeline child at a depth (tests and the test page). @internal */
  _layerObject(depth: number): DisplayObject | undefined {
    return this._layers.get(depth)?.obj;
  }
}

function mergePlace(s: LayerState, op: PlaceOp): void {
  if (op.m) s.m = op.m;
  if (op.cx) s.cx = op.cx;
  if (op.clip !== undefined) s.clip = op.clip;
  if (op.ratio !== undefined) s.ratio = op.ratio;
  if (op.blend !== undefined) s.blend = op.blend;
  if (op.filters) s.filters = op.filters;
  if (op.name !== undefined) s.name = op.name;
}
