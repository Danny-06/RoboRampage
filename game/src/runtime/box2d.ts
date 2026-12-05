// Game classes that extend a box2dweb class (FixtureDefinition extends b2FixtureDef, WorldContactListener extends
// b2ContactListener).
//
// box2dweb builds an object in two steps: `function b2FixtureDef() { b2FixtureDef.b2FixtureDef.apply(this, ...);
// if (this.constructor === b2FixtureDef) this.b2FixtureDef.apply(this, ...); }`. The second step, which sets the
// defaults (friction 0.2, the filter bits, ...), runs only for the library's own class; box2dweb's subclasses call
// it themselves. ActionScript's `super()` ran Box2DFlash's whole constructor, so a game subclass calls this right
// after `super()`.
export function initBox2DBase(self: object, className: string): void {
  const init = (self as Record<string, unknown>)[className];
  if (typeof init !== 'function') throw new Error(`initBox2DBase: ${className} has no initialiser`);
  (init as () => void).call(self);
}
