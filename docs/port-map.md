# Port map: summary

Phase 2, step 5. The full map is `docs/port-map.csv`: one row per class of the main SWF (572 rows). It is a copy of
`reports/census/port-map.csv`, made by `tools/code_census.py`. To refresh it, run the tool again and copy the file.

Each row holds:

- the class, its file, its part, and its category: `port`, `replace` or `drop`;
- the reason, and the TypeScript file it becomes;
- its size, base class, dependency level and cycle group;
- what it depends on, and how many classes use it;
- its trap counts (PLAN.md section 9);
- a `status` column. Since Phase 6 it is written by `tools/port_status.py`: `ported`, `todo`, `replaced` or
  `dropped` from the files, and `reviewed` or `verified` from `docs/port-reviews.csv`, which keeps the review
  records apart from the map. Run it again after the census is refreshed, since the census resets the column.

## What happens to the 572 classes

| part | port | replace | drop | how |
|---|---:|---:|---:|---|
| game code | 300 | 0 | 0 | translated to TypeScript, same names and structure |
| Box2D | 0 | 92 | 0 | box2dweb with four edits; types from @types/box2d (PLAN.md 4.6) |
| portal | 0 | 11 | 70 | the 11 classes the game uses become local stubs: `GameManager`, `GameServices`, `GamePlayer`, `GameAvatars`, `YoMe`, `AvatarParts`, `AvatarRegistration`, and the events `AvatarEvent`, `AwardsEvent`, `GameManagerEvent`, `HighscoreEvent`. The same goes for the package-level variable `MiniclipGameManager` (26 places). The stubs mean no login, a local high score and awards, and no tracking. |
| maashaack | 0 | 0 | 41 | not used by the game |
| fl | 4 | 0 | 15 | `fl.transitions.Tween`, `TweenEvent`, `fl.transitions.easing.Regular`, `fl.motion.easing.Quadratic` |
| assets | 0 | 32 | 0 | the asset pipeline (Phase 3) |
| other | 5 | 0 | 2 | ported: `MacMouseWheelHandler`, `MouseScrollDispatcher`, `GlobalMouse`, `GlobalMouseEvent`, `FontAsset`. Dropped: `IFlexAsset`, the splash screen's `DropShip_6`. |
| **total** | **309** | **135** | **128** | |

The ported classes hold 15,390 lines of code (blank lines and lone braces not counted).

## Order of work

The order comes from the dependency levels, 0 to 19 (`reports/census/dependencies.md`). A class of level n
depends only on lower levels and on its own cycle group.

1. Levels 0–2:
   - types and helpers;
   - the state machine (`FiniteStateMachine` and `State` need each other);
   - `World`, `BaseActor`, `Actor`, `WorldContactListener`, `ContactNotification` (one cycle group, level 2).
2. Levels 3–11:
   - rendering base (`Renderer`, `SpriteController`, `ActorSpriteCtrl`);
   - terrain, waves, sound, particles, screens base.
3. Level 12: one group of 81 classes that need each other. It holds all robots, their builders and states, the
   weapons, `HeroController` and `RobotFactory`.
   - TypeScript allows this cycle as long as no static initialiser or base class needs another class of the group
     while the modules load (trap 14).
   - The class tree inside the group gives the load order: `BossState` (21 subclasses), `BaseRobot`, `LandRobot`
     and so on.
4. Levels 13–19: `HUD`, `ScrapAttackRenderer` and the sprite controllers, `GameWrapper`, then `Main`,
   `ScrapAttackGameScreen` and `ScrapAttackMainMenu`.

## Where the work is hardest

These are the ported classes with the most trap places, not counting the very common ones: `int` (571),
"no value" (1,456) and event handlers.

| class | code lines | main traps |
|---|---:|---|
| `GameWrapper` | 535 | 34 method references, 7 keys, 4 `ENTER_FRAME`, bitmap (pause), clock |
| `RoboMeSpCtrl` | 236 | 15 timeline, 14 `as`, units, colour |
| `HUD` | 265 | 14 `as`, 9 method references, 5 clock, 4 timeline |
| `SmokeEmitter` | 73 | 32 statements in static initialisation |
| `ScrapAttackMainMenu` | 88 | 6 timeline, 2 `ENTER_FRAME`; starts the game from a clip's last frame |
| `PowerBar`, `BossSpCtrl` | 108, 119 | 14 `as`, 4 timeline each |
| `CutScene` | 58 | 6 timeline, 3 `ENTER_FRAME` |
| `CrossFadingPool` | 78 | 11 `as`, 6 method references, tweens on volume |
| `Rasterizer` | 49 | 5 bitmap, 8 numbers: `BitmapData.draw`, `copyPixels` |
| `TerrainSpriteCtrl` | 118 | bitmap fill, `ColorMatrixFilter`, the baked debris bitmap |
| `ScrapAttackRenderer` | 165 | 11 `as`, reflection (`assets.BazookaAim`) |

All counts:

- trap census by class: `reports/census/trap-census.csv`;
- trap census explained: `reports/census/trap-census.md`;
- Flash API use: `reports/census/api-census.md`.

## How far to trust it

The census is checked mechanically on every run:

- every one of the 594 files is read;
- the reader matches the bytecode for all 572 classes, every member's kind and declared type: 0 differences;
- every Flash member it finds is in `tools/flash_api_table.txt`: 0 missing.

It follows typed chains (`a.b.c()`) through declared types.

- A chain stops at an untyped value. The stops are counted in `reports/census/api-census.md`: Array entries 832,
  `Object` 359, and others.
- The check by name: 1,020 places in the game code use, after a dot, a name that only Flash classes have.
  Chain-following reached 1,013 of them. The 7 left over are listed in the API census: `gotoAndPlay` 4 times
  (on `_poses[x]`), `left` and `right` once each (on an `Object`), `getChildByName` once.

Uses behind untyped values can therefore be missing from the counts. The timeline and display counts are lower
bounds.
