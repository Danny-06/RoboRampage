// ActionScript 3 semantics that TypeScript does not have. See docs/port-conventions.md.

/**
 * Trap 20: ActionScript runs a constructor's field initialisers, and any statements written before `super(...)`,
 * before the base class's constructor. JavaScript cannot touch `this` before `super()`.
 *
 * A constructor that has such code registers it with `preSuper(new.target, (self) => { ... })` right before its
 * `super(...)` call. The base-most constructor of the family calls `runPreSuper(this, new.target)` first thing;
 * it runs the registered code in registration order, which is ActionScript's order: the most derived class's
 * code first, then its base's, down to the root.
 *
 * A construction that happens while the arguments of `super(...)` are worked out (a `new X()` in an argument)
 * registers and runs its own code in between, so it never takes another object's. An object of the same class
 * constructed inside its own pre-super code is not supported (the original does not do it).
 */
type Hook = (self: never) => void;
interface Pending {
  cls: abstract new (...args: never[]) => unknown;
  hook: Hook;
}
const pending: Pending[] = [];

export function preSuper<T>(cls: abstract new (...args: never[]) => T, hook: (self: T) => void): void {
  pending.push({ cls, hook });
}

export function runPreSuper(self: object, cls: abstract new (...args: never[]) => unknown): void {
  let start = pending.length;
  while (start > 0 && pending[start - 1].cls === cls) start--;
  const mine = pending.splice(start);
  for (const p of mine) (p.hook as (self: object) => void)(self);
}

/** Pre-super code registered but not run: a constructor called preSuper and its root never ran it. Tests only. */
export function pendingPreSuper(): number {
  return pending.length;
}

/**
 * The root of a class family that has pre-super code and would otherwise extend Object. Classes that extend a
 * Flash class (EventDispatcher and every display object) get the same from it.
 */
export class AS3Object {
  constructor() {
    runPreSuper(this, new.target);
  }
}

/** ActionScript `int(x)` and assignment to an `int`: truncate towards zero and wrap to 32 bits. */
export function int(x: number): number {
  return x | 0;
}

/** ActionScript `uint(x)` and assignment to a `uint`. */
export function uint(x: number): number {
  return x >>> 0;
}

/** ActionScript `x as T` for a class: the object, or null when it is not one. */
export function as<T>(x: unknown, cls: abstract new (...args: never[]) => T): T | null {
  return x instanceof cls ? x : null;
}

/**
 * An ActionScript interface at run time. A TypeScript interface leaves nothing behind, so each game interface that
 * code tests with `is` or `as` also exports a value of the same name: `export const IGameScreen =
 * new AS3Interface('IGameScreen', [IScreen])`. A class that implements it calls `implement(Cls, IGameScreen)`
 * after its declaration; `isA(x, IGameScreen)` is `x is IGameScreen`, true for subclasses and for every interface
 * the implemented one extends.
 */
export class AS3Interface {
  constructor(
    readonly name: string,
    readonly bases: readonly AS3Interface[] = [],
  ) {}

  /** This interface or one it extends, at any depth. */
  extendsOrIs(other: AS3Interface): boolean {
    return this === other || this.bases.some((b) => b.extendsOrIs(other));
  }
}

const implemented = new WeakMap<object, AS3Interface[]>();

export function implement(cls: abstract new (...args: never[]) => unknown, ...ifaces: AS3Interface[]): void {
  const proto = cls.prototype as object;
  implemented.set(proto, [...(implemented.get(proto) ?? []), ...ifaces]);
}

/** ActionScript `x is I` for an interface. */
export function isA(x: unknown, iface: AS3Interface): boolean {
  if (x === null || typeof x !== 'object') return false;
  for (let p = Object.getPrototypeOf(x) as object | null; p; p = Object.getPrototypeOf(p) as object | null) {
    if (implemented.get(p)?.some((i) => i.extendsOrIs(iface))) return true;
  }
  return false;
}

/** ActionScript `x as I` for an interface. */
export function asA<T>(x: unknown, iface: AS3Interface): T | null {
  return isA(x, iface) ? (x as T) : null;
}

/** An ActionScript `Class` value: a constructor taking no arguments (asset classes, getDefinitionByName). */
export type Class<T = unknown> = new () => T;

/** ActionScript `x as Class`. */
export function asClass<T = unknown>(x: unknown): Class<T> | null {
  return typeof x === 'function' ? (x as Class<T>) : null;
}

/** ActionScript `T(x)` for a class: null stays null, an object of another class throws TypeError (trap 4). */
export function cast<T>(x: unknown, cls: abstract new (...args: never[]) => T): T | null {
  if (x === null || x === undefined) return null;
  if (x instanceof cls) return x;
  // cls.name only names the class in the message (a minifier may shorten it); nothing depends on it.
  const what = typeof x === 'object' ? 'an object' : typeof x;
  throw new TypeError(`Error #1034: Type Coercion failed: cannot convert ${what} to ${cls.name}.`);
}
