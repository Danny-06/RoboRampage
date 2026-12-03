// Classes linked to a library symbol: Flash gives an instance of such a class the symbol's timeline when it is
// constructed (`new MainHud()` has its placed children right after super()). The asset registry
// (runtime/assets.ts) links each symbol's class here when its SWF loads; the MovieClip and Sprite constructors
// look their class up.
//
// A subclass of a linked class gets the timeline too (the nearest linked class up the chain), as in Flash.
// Named children become properties of the instance (see `nameChild`). A game class that declares those
// properties must leave them without an initialiser: TypeScript would run it after the timeline has set them
// (trap 20, docs/port-conventions.md).
import type { ColorTransform8, Glow, Matrix6, SpriteChar } from '../../runtime/timeline/format';
import { DisplayObject } from './DisplayObject';

/** What a timeline knows about the object at one depth. */
export interface LayerState {
  char: number;
  /** Frame (from 0) of the tag that created the object. */
  bornAt: number;
  m?: Matrix6;
  cx?: ColorTransform8;
  clip?: number;
  ratio?: number;
  blend?: number;
  filters?: Glow[];
  name?: string;
}

/** The library a timeline makes its children from (runtime/timeline/library.ts). */
export interface TimelineHost {
  /** Run frame scripts (stop()). Off to compare with renders that ignore them. */
  readonly scripts: boolean;
  /** A new display object for a character, as a timeline places it. */
  create(charId: number): DisplayObject;
  /** Applies a placement's matrix, colour transform, blend, filters, ratio, clip depth and name. */
  style(o: DisplayObject, s: LayerState): void;
}

export interface TimelineLink {
  host: TimelineHost;
  def: SpriteChar;
}

type AnyClass = abstract new (...args: never[]) => unknown;
const links = new Map<AnyClass, TimelineLink>();

export function linkTimeline(cls: AnyClass, host: TimelineHost, def: SpriteChar): void {
  links.set(cls, { host, def });
}

/** The timeline of the nearest linked class from `cls` up to (not including) `stopAt`. */
export function linkedTimeline(cls: AnyClass, stopAt: AnyClass): TimelineLink | null {
  for (let c: AnyClass | null = cls; c && c !== stopAt; c = Object.getPrototypeOf(c) as AnyClass | null) {
    const l = links.get(c);
    if (l) return l;
  }
  return null;
}

/** Flash sets a declared property of the clip's class to a named child. Done for every named child here. */
export function nameChild(owner: object, name: string, child: DisplayObject): void {
  if (isSettable(owner, name)) (owner as Record<string, unknown>)[name] = child;
}

/** Undoes nameChild when the child leaves the timeline. */
export function unnameChild(owner: object, name: string, child: DisplayObject): void {
  if (!isSettable(owner, name)) return;
  const self = owner as Record<string, unknown>;
  if (self[name] === child) self[name] = null;
}

/**
 * A name can become a property unless that would overwrite one of the class's methods, accessors or other data
 * (a field that holds anything but null or a display object).
 */
function isSettable(o: object, name: string): boolean {
  for (let p: object | null = o; p; p = Object.getPrototypeOf(p) as object | null) {
    const d = Object.getOwnPropertyDescriptor(p, name);
    if (!d) continue;
    if (!('value' in d) || typeof d.value === 'function') return false;
    return d.value === null || d.value === undefined || d.value instanceof DisplayObject;
  }
  return true;
}
