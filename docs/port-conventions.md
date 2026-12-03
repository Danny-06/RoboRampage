# Port conventions

How an ActionScript class becomes a TypeScript file. PLAN.md 4.2 (structure-preserving translation) and section 9
(the trap list) say why; this note says how. Written in Phase 4, before the first game class is ported. Every
rule here has a unit test in `game/tests/unit/` or a check in `npm run check`.

## Files and names

- One file per class, at the class's package path under `game/src/game/`:
  `com.miniclip.box2dgame.World` → `game/src/game/com/miniclip/box2dgame/World.ts`.
- The class, its members and their order stay as in the decompiled file. Decompiler names (`param1`, `_loc3_`)
  may be renamed only inside a method, never members.
- The Flash API comes from the compatibility layer, `game/src/flash/`, under Flash's own names and package paths:
  `import { Point } from '../../flash/geom/Point'` mirrors `import flash.geom.Point`. Nothing in the game code
  calls PixiJS directly.
- Anything that differs on purpose names its entry in `docs/deviations.md` in a comment (`// DV1: ...`).

## Values (traps 1, 2, 17)

- **`int` and `uint`:** every assignment to an `int` or `uint` variable or field that can receive a fraction or an
  out-of-range value goes through `int(x)` or `uint(x)` from `game/src/flash/as3.ts` (`x | 0`, `x >>> 0`). Pure
  counters that only ever get `+ 1` may stay plain. The trap census lists the places per class.
- **Defaults:** every field and local gets ActionScript's default written out: `int`/`uint` 0, `Number` NaN,
  `Boolean` false, everything else null. TypeScript's `undefined` never stands for an ActionScript value.
- **Number formatting and rounding** go through the tested helpers; `Math.round` on negatives and `%` on
  negatives behave the same in both languages (tested), `toFixed` does not exist in the game code.

## Functions and casts (traps 3, 4)

- **Handlers** passed to `addEventListener`, timers or tweens are arrow-function fields, so `this` is bound and
  `removeEventListener` gets the same function object back:
  `private onTimer = (e: TimerEvent): void => { ... };`
- **`x as T`** becomes `as(x, T)`, which returns null on a mismatch, wherever the code tests the result.
  A TypeScript `x as T` is allowed only where the original's `as` cannot fail (the type is checked just before).
- **`T(x)` casts** to a class become an `instanceof` check that throws `TypeError`, as Flash's cast does.

## Collections (traps 5, 6)

- `Dictionary` becomes `Map` (object keys keep their identity). `Object` used as a string-keyed map becomes
  `Map<string, ...>` when the code iterates it, so the order is insertion order; the port map flags loops whose
  order could matter.
- `Array.sort` / `sortOn` with flags get an explicit comparator that reproduces the flags. `Vector` stays an
  array; writes past the end that Flash would refuse are checked where the trap census lists them.

## Constructors (trap 20)

ActionScript runs field initialisers, and the statements written before `super(...)`, **before** the base class's
constructor. JavaScript runs field initialisers after `super()` returns and forbids `this` before it. The
compiler is set to `useDefineForClassFields: false`, so a field declared without an initialiser emits nothing.

- In a class whose base constructor calls a method the class overrides (the port map flags these families), or
  whose constructor has statements before `super(...)` that use `this` (77 constructors,
  `reports/decompile-health/constructor-init-order.md`):
  - fields are declared without initialisers (`private _builder!: CrazyGunBuilder;`);
  - the initialisers and the statements before `super(...)` go, in their order, into
    `preSuper(new.target, (self) => { ... })` right before the `super(...)` call, with `self` for `this`;
  - the family's root class extends `AS3Object` (or a Flash class, which does the same) and so runs the
    registered code first. The result is ActionScript's order: the most derived class's pre-super code first.
- Statements before `super(...)` that do not use `this` (preparing an argument) stay where they are: TypeScript
  allows them.
- Everywhere else, field initialisers stay on the field, as in the original.

Example, `CrazyGun` (the original sets `_builder` and `_cage` before `super(...)`, and `LandRobot`'s constructor
chain calls `initialize`, which `CrazyGun` overrides and which reads them):

```ts
constructor(p1: TerrainActor, p2: CageActor, p3: CrazyGunBuilder, p4: MotionConfig, ...) {
  preSuper(new.target, (self) => {
    self._inclinationInertia = 20;   // field initialisers, in declaration order
    self._targetWeaponAngle = 0;
    self._builder = p3;              // the original's own statements before super(...)
    self._cage = p2;
  });
  const filter = new b2FilterData();   // does not use `this`: stays here
  filter.categoryBits = CategoryBits.ENEMY;
  super(p1.world, p4, filter);
  ...
}
```

### Classes linked to a library symbol

A class that the SWF links to a symbol (`assets.MainHud`, and every game class the asset manifest names) gets the
symbol's timeline, pixels or samples in the Flash constructor it extends: `MovieClip` and `Sprite` place the
symbol's children at the end of their constructors, `BitmapData` and `Sound` take the embedded data
(`game/src/flash/display/timelineLinks.ts`, `game/src/runtime/registry.ts`). The asset registry links a game
class when its SWF loads, if the class is registered under the symbol's name first (`registerClass`); a symbol
without a game class gets a generic one.

- **Fields that hold named children** (`public var barEnergy:MovieClip;` in `MainHud`) are declared without an
  initialiser: `barEnergy!: MovieClip;`. The timeline sets them at the end of `MovieClip`'s constructor; an
  initialiser (`= null`) would run after that and undo it (tested in `game/tests/unit/runtime.test.ts`).
- The class needs a constructor without required parameters: a timeline that places the symbol constructs it
  with none, as Flash does.

## Statics and imports (traps 14, 15)

- Static initialisers do not use other classes of the game: ES modules run them at import time, not on first use.
- No import cycle between modules that run code (`npm run cycles`, part of `npm run check`). Type-only imports
  (`import type`) do not count. Base classes never import their subclasses at run time.
- Classes found by name (`getDefinitionByName`, `ApplicationDomain.getDefinition`) are registered by name in the
  asset registry. `constructor.name` is never used: a minifier changes it.

## Not yet ported

A class or method that is not ported yet is a stub that calls `stub('Class.method')`
(`game/src/runtime/stub.ts`): it logs once per name and shows on the development overlay, so a missing piece is
never silent.
