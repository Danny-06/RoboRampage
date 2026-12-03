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
