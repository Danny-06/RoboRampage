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
    In a family whose root does neither, `preSuper` code never runs: when the base constructor calls nothing
    overridden, set the fields after `super()` instead (`DroneBopperBuilder`). `tests/unit/presuper.test.ts`
    checks every class that uses it.
  - A method that such an overridden call passes on as a callback stays a method (called through an arrow at
    the call site), not an arrow-function field: fields do not exist yet while the base constructor runs
    (`DelayedTween.delayedstart`).
- Statements before `super(...)` that do not use `this` (preparing an argument) stay where they are: TypeScript
  allows them.
- Everywhere else, field initialisers stay on the field, as in the original.
- A field whose start value is a plain constant (a number, string, boolean or null) needs no code in
  ActionScript: the value is stored with the field and set when the object is created, before any constructor.
  When a subclass sets such a field of its base class before `super(...)`, an initialiser in the base class
  would undo it. Declare the field without initialiser and put the start value on the prototype after the class
  (`Object.assign(BossState.prototype, { _navTargetID: 'center', ... })`): an object reads it until it sets
  its own (`BossState` and `BazookaRetractingState`, tested in `tests/unit/boss.test.ts`).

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
- Such classes live in `game/src/game/assets/` (one per symbol the game extends or creates with `new`; 11 in the
  Phase 5 slice). They register themselves when their module loads, so they are imported before the SWF loads.
- A linked bitmap class is made at the library image's size whatever its constructor passes on, as in Flash
  (`new TerrainTexture01(0, 0)` in `TerrainSpriteCtrl`; trap 24).
- An embedded font (`HUD_font0`) is not a game class: the asset registry makes its class when the SWF loads. Code
  that needs it looks it up by name (`getDefinitionByName`).

### Listeners set up during a base constructor

A handler that is added while a base constructor runs (from an overridden method or setter, or a tween made in
`setDisplayObject`) must exist before `super(...)`. Declare it as a field without initialiser, set it in
`preSuper` to an arrow that calls a method, and keep the body in that method (`MainMenu.handleClick`,
`TerrainSpriteCtrl`). A handler added after `super(...)` returns stays an ordinary arrow field.

## Accessors and private names (traps 22, 23)

- An ActionScript `override` of only the getter (or only the setter) keeps the other half from the base class.
  A JavaScript accessor defined with one half has no other half at all. Write the missing half out, calling
  `super` (`UpgradeableGun.ammunition`, `TerrainSpriteCtrl.actor`, `BazookaAimCursorSprCtrl.actor`). A scan of
  the whole decompile in Phase 5 found no others: the remaining one-sided overrides (`BossShoulderSaw.turnedOn`,
  `Animator3D.initialPosition`, `GlobalMouseEvent.stageX`/`stageY`) override an accessor that has only that half
  in the base class too.
- ActionScript keeps each class's private members apart; TypeScript refuses a private name that a base class
  already uses (TS2415). The subclass's private is renamed to its class name with a lowercase first letter, `_`
  and the field name: `Explosion._velocity` becomes `explosion_velocity`. The compiler finds every case.
- A local the original works out and never reads stays, with
  `// eslint-disable-next-line @typescript-eslint/no-unused-vars -- ...` saying so.

## Statics and imports (traps 14, 15)

- Static initialisers do not use other classes of the game: ES modules run them at import time, not on first use.
- A static that the original fills from an asset (`ExplosionEmitter`'s shrapnel bitmaps, `SmokeEmitter`'s
  templates) is filled by an `initStatics()` that the constructor calls first, once: assets exist only after their
  SWF has loaded, which is later than the module.
- Import cycles are allowed, as the game's state machines need them (`RoboMeStateMachine` and its states), but
  nothing that runs while modules load may join two modules of one cycle: `extends`, a static initialiser or
  block, a top-level statement (`implement(...)`), a decorator or a computed member name. `npm run cycles` (part
  of `npm run check`) fails on such a use. Type-only imports (`import type`) do not count. Base classes never
  import their subclasses at run time.
- Where the only value use is a cast to a class inside such a cycle (`renderer as ScrapAttackRenderer` in
  `RobotSpCtrl`, the state machine in `InsaneSawState`), the import is type-only and the cast unchecked, with a
  comment saying why.
- Classes found by name (`getDefinitionByName`, `ApplicationDomain.getDefinition`) are registered by name in the
  asset registry. `constructor.name` is never used: a minifier changes it.

## Not yet ported

A class or method that is not ported yet is a stub that calls `stub('Class.method')`
(`game/src/runtime/stub.ts`): it logs once per name and shows on the development overlay, so a missing piece is
never silent.
