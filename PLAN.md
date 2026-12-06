# Robo Rampage: Flash to web port plan

Prepared 2 December 2026. Phase 0 (setup) was completed on 3 December 2026, and Phase 1 (extract and
decompile) passed its gate the same day; nothing has been ported yet. Every number in sections 2 to 6 comes
from a read-only inventory of the SWF files; what Phase 1 measured is under Phase 1 in section 7.

| Phase | What | Status |
|---|---|---|
| Inventory | Map what is inside the SWFs | Done (`reports/inventory/`) |
| Inputs | Find `assets/waves.json` | Done 3 December 2026: in the second copy, checked (section 2.6) |
| 0 | Project setup and safety net | Done 3 December 2026: gate passed (results under Phase 0 in section 7, details in `docs/toolchain.md`) |
| 1 | Extract and decompile | Gate passed 3 December 2026 (results under Phase 1 in section 7, details in `docs/extraction.md`). The Box2D comparison is done too: Box2DFlash 2.1a with two changed methods (`reports/box2d/`). `extracted/` is committed as the baseline. Phase 1 is complete |
| 2 | Understand the game, decide the stack | Gate passed 3 December 2026: you confirmed the architecture notes, the port map and the stack (`docs/decisions.md` D1). Step 1, the reference run: blocked in Ruffle by the portal, but the original runs in your Flash projector once its folder is trusted; first captures in `reference/projector/` (`docs/reference-run.md`). Results under Phase 2 in section 7 |
| 3 | Asset pipeline | Gate passed 3 December 2026 (results under Phase 3 in section 7, details in `docs/asset-pipeline.md`) |
| 4 | Runtime foundation | Gate passed 3 December 2026: unit tests green, test page `game/asset-test.html` played (results under Phase 4 in section 7) |
| 5 | Vertical slice (first playable) | Gate passed 6 December 2026 on your word: you played it against the original and the feel matches |
| 6 | Port the rest | Done 6 December 2026: closed on your word, all 307 classes ported and reviewed in 19 batches, each batch's gate met (results under Phase 6 in section 7) |
| 7 | Portal replacements and screens | Started 6 December 2026 on your word; every item done: high scores (DV6), settings and cheats (DV8), MAIN MENU (DV10), awards (DV11), credits, instructions and the sound toggle checked, the version label fixed (a dropped timeline class). Closes on your word (results under Phase 7 in section 7) |
| 8 | Parity QA and hardening | Not started |
| 9 | Package | Not started |

---

## 1. Goal and scope

**Goal.** A browser version of Robo Rampage that plays like the Flash build in the zip (its string table carries
"v1.0.9"), written as a new TypeScript code base from the decompiled ActionScript 3 and the original art and
sound. No plugin, static files only.

**In scope.** The game SWF and its 15 asset SWFs.

**Out of scope.** The portal layer around the game (loader, highscores box, avatar loader, ad player, language
flags). Where the game needs one of those services, it gets a small local replacement (section 4.7).

**Rights.** You have told me the game is yours and the plan proceeds on that. The files carry the publisher's
namespace and branding throughout (`com.miniclip.*` packages, logo, links). The portal layer is left out either
way, because its servers no longer exist. Whether the publisher's name and logo stay on the screens is your
decision (section 3).

**Done means:**

- Every screen, enemy, weapon, bonus, wave type, award and sound of the original is present and behaves the same,
  judged by the parity checklist (Phase 8) and by your own play-test.
- It runs at 60 fps in current Chrome, Edge, Firefox and Safari on desktop, with keyboard, mouse and wheel.
- Every original class is accounted for in the port map (ported, replaced, or dropped with a reason), and every
  bitmap, animation frame and sound is accounted for in the asset manifest.
- Known differences from the original are written down in `docs/deviations.md`.
- One command builds the game and one command runs every check.

---

## 2. What is in the files

Two copies of the game have been examined.

| Copy | File | Contents |
|---|---|---|
| First | `F:\Robo Rampage.zip`, 11,651,410 bytes, sha256 `3dc0240f59f47dd70a63e54b82ebe665b0b7cf840e7ad9c3eb307ea13c34b0fa` | 32 SWFs: the game, its assets, the portal loader and widgets. No data file |
| Second | `F:\robo-rampage_.zip`, 10,535,891 bytes, sha256 `e86d401def69d3056ad81b1cf2b46037a9dc5cf3bcccfd8e7644cadb288b1449` | An Internet Archive item (public since 20 November 2023, creator field "Miniclip", set up to run in Ruffle): the game SWF, the 15 asset SWFs, `assets/waves.json`, cover art, one gameplay screenshot, archive metadata. No portal loader |

The 16 game SWFs are byte-identical in both copies, so the inventory below applies to both. All 25 files of the
second copy match the SHA-1 values in its own file list. Its two `.png` images are really JPEG data.

Correction to what I said earlier in the chat: I guessed ActionScript 2 from the file name `allflags_as2.swf`.
That file is a portal widget. **The game is ActionScript 3.**

### 2.1 Files

| Group | Files | What it is |
|---|---|---|
| Game | `games/robo-rampage/es/roborampage_original.swf` (2.6 MB) | The game. SWF 10, AS3, 600x600 at 60 fps, document class `Main`, compiled with Flex SDK 4.1 on 2010-12-23 |
| Game assets | 15 SWFs in `games/robo-rampage/es/assets/` and `assets/weapons/` (7.6 MB) | Art libraries (`blimp`, `boss`, `crazygun`, `dronebopper`, `effects`, `insanesaw`, `instructions`, `junk`, `robome`, `robome_defeated`, `bazooka`, `flamethrower`, `machinegun`, `tazer`) and `audio.swf`. Loaded at run time |
| Portal loader | `games/robo-rampage/es/gameloader.swf` | 920x670 wrapper with 358 classes of its own. Not the game |
| Portal widgets | `swfcontent/*`, `swf/components/*`, `swf/libraries/avatar/*` (15 files) | Flags, highscores box, Facebook proxy, avatar loader and parts, ad player. Not the game |

The folder is called `es`, but the text readable so far (HUD labels, sound names) is English. Menu and
instruction text is stored as glyph outlines and gets read in Phase 1. Read in Phase 1: all 31 texts are
English as well (listed in `docs/extraction.md`).

### 2.2 Code (main SWF: 572 classes, 308 KB of method bytecode)

| Part | Classes | Bytecode | Methods | What happens to it |
|---|---:|---:|---:|---|
| **Game code** (`com.miniclip.scrapattack`, `box2dgame`, `terraingame`, `gameutils`, `Main`, `InputManager`, `XFormData`) | **301** | **117 KB** | **1,447** | **Ported by hand, class by class** |
| Box2D physics, version string "2.1alpha" (Box2DFlash) | 92 | 95 KB | 642 | Replaced by the JavaScript port of the same library (4.6) |
| Portal services (`gamemanager`, `blackbox`, `net`, `events`, `loggers`, `utils`, JSON) | 81 | 31 KB | 848 | Replaced by a small local facade (4.7) |
| maashaack utility library (`system.*`, `core.*`) | 41 | 28 KB | 324 | Dropped; only helpers the game itself calls are ported |
| Adobe `fl.motion` / `fl.transitions` | 18 | 17 KB | 186 | Dropped; a small `Tween` is ported, the one motion clip is reproduced |
| Asset and Flex stubs, mouse-wheel helpers | 39 | 3 KB | 36 | Not needed (native wheel events, asset registry) |

So about 38% of the code is the game. Expect roughly 10,000 lines of AS3 once decompiled (an estimate from the
bytecode size; Phase 1 gives the real count).

Phase 1 count: the game code is 301 script files with 25,391 lines of decompiled text, of which 14,846 are
lines of code (not blank, not a lone brace). That is half as much again as the estimate. The whole main SWF is
58,563 lines, 34,228 of them code; the game is 43% of that (`reports/decompile-health/source-size.md`).
One correction to the table: `XFormData` is not game code. It is a helper class inside Adobe's
`fl/motion/ColorMatrix.as`, so the game has 300 classes and `fl` has 19.

Health of the code for decompiling:

- All AS3 blocks in the 16 game files parse cleanly to the last byte.
- Not obfuscated: 100% of class and member names are ordinary identifiers.
- No debug information: class, method and field names survive, but local variable names are gone and will read
  `_loc1_`, `_loc2_`. Renaming locals is part of the porting work and a known source of slips.

### 2.3 Art (16 game files)

| Item | Count | Note |
|---|---:|---|
| Bitmaps | 1,068 (17.5 megapixels) | 1,033 JPEG with alpha, 29 JPEG, 6 lossless. This is pre-rendered art |
| Animated symbols (sprites) | 258, of which 89 multi-frame, 4,700 frames | Timelines that place the bitmaps |
| Placements on timelines | 3,081 | 1,491 are tween steps, 566 scaled, 469 rotated or skewed |
| Named child instances | 135 | Code reaches into clips by these names (`attacking`, `walking`, `cannon`, `yome` ...) |
| Vector shapes | 155 (20 KB) | Small interface pieces. No vector renderer is needed |
| Morph shapes, masks, buttons | 2, 15, 6 | |
| Static text blocks, dynamic text fields | 20, 11 | Fonts: Impact, QTypeSquare, Arial, Times New Roman, one embedded HUD font |
| Filters and blend modes | Glow x77; overlay x25, screen x7, multiply x3, add x1 | |
| Colour transforms | 27, of which 18 with offsets | Offsets need more than a tint |
| Frame scripts in asset SWFs | 10 | Tiny, most likely `stop()` |

### 2.4 Audio

80 embedded MP3 sounds, 692 seconds, 5.1 MB: 78 in `audio.swf`, 2 in the main SWF. Rates from 11 to 44.1 kHz.
Six long themes (title, three game themes, boss fight, game over), the rest are effects and voice lines.
MP3 data can be copied out without re-encoding.

### 2.5 Findings that shape the plan

1. **The game is driven by a data file.** It loads `assets/waves.json` at start (`Main._wavesURL`, `WaveLoader`).
   The first copy lacks it; the second has it (section 2.6). It holds the wave definitions and the list of asset
   files to load, which is why the code does not contain the asset file names.
2. **The game expects portal services at startup**: game manager, site lock, avatar ("YoMe"), awards, highscores,
   tracking. All of that has to be replaced before anything runs.
3. **Art is bitmaps on timelines**, so the right pipeline is texture atlases plus a small data-driven timeline
   player. The code uses `gotoAndStop`, `gotoAndPlay`, `currentFrame`, `totalFrames` and child names, and the
   player has to offer exactly those.
4. **Physics is Box2DFlash 2.1 alpha.** A JavaScript conversion of that same code exists.
5. **Asset SWFs were authored at 15, 24, 58 and 60 fps, but Flash plays loaded SWFs at the host's rate (60).**
   How each animation is really advanced has to be read from the code, not from the asset file.
6. **Some code draws with `BitmapData` and bitmap fills** (`draw`, `copyPixels`, `merge`, `applyFilter`,
   `fillRect`, `beginBitmapFill` are all referenced). Going by class names the users are probably `Rasterizer`,
   `TerrainRenderer`, `TazerRayTiling`, `ScrollingBackground` and the avatar bitmap; the API census in Phase 2
   settles which. These calls have no one-to-one equivalent in a WebGL renderer.
7. **Flash API in use** (whole SWF): 20 display classes, `GlowFilter`, `ColorMatrixFilter`, `ColorTransform`,
   `Matrix`, `Point`, `Rectangle`, `Sound`/`SoundChannel`/`SoundTransform`, `SharedObject`, `URLLoader`, `Loader`,
   `ApplicationDomain`, `TextField`/`TextFormat`, `Keyboard`, `Timer`, `Dictionary`, `getTimer`, `setTimeout`,
   `getDefinitionByName`, `describeType`. The full list is in `reports/inventory/summary.txt`.

How these numbers were produced: `tools/swf_inventory.py` reads the zip directly, walks every tag and every AS3
class table, and writes `reports/inventory/summary.txt` and `inventory.json`. It extracts and runs nothing.

### 2.6 `waves.json` (found in the second copy)

3,089 bytes, sha256 `f4b1b3cf3edf3824473588e26f1bdb5745d6bc261ef6bb5d539f151d63642f13`. Valid JSON, three keys:

- `assets`: 15 paths, in load order. They are exactly the 15 asset SWFs we have, so no asset file is missing.
- `waves`: 20 entries (table below).
- `namespaces`: `["assets."]`. This build's code never reads that key.

| Type | Count | Fields | What it appears to be |
|---|---:|---|---|
| 2 | 2 | `duration`, `items` (each with `time`, `type`, `details`) | Scripted wave: timed sounds, on-screen text, instruction panels, a weapon-upgrade drop |
| 3 | 12 | `difficulty` (1 to 13), `enemies` (6 digits), `weapons` (4 digits), `health`, optional `requiredSize` | Generated enemy wave |
| 5 | 3 | `difficulty` (5, 9, 14), `weapons`, `bossweapons` (5 digits), `health` | Boss wave |
| 6 | 3 | `duration`, `text` ("AWESOME!") | Message after each boss |

Checked against the game files:

- Every key the file uses, other than `namespaces`, exists in the code's string table, and so do the four item
  types (`sound`, `text`, `asset`, `actor`).
- The four sound ids exist in `audio.swf`, the two instruction panels exist in `instructions.swf`, and the actor
  id `WeaponUpgrade` exists in the code.
- The digit counts fit the code: six enemy flags and four weapon flags in `WaveFlags`, five boss attacks.

Still to be read from the code in Phase 2, not guessed: what each digit means, what `requiredSize` controls,
whether wave types 1 and 4 exist, and what the game does after the twentieth wave.

The file is the one archived with these SWFs. Whether the live site ever served a different revision is unknown.

---

## 3. What I need from you

| # | Question | Why it matters | If you have no answer |
|---|---|---|---|
| 1 | Do you have `assets/waves.json`? | Wave definitions and the asset list | **Answered 3 December 2026:** found in the second copy and checked (section 2.6) |
| 2 | Do any original sources survive (AS3 project, FLA files, source renders)? | Real source beats decompiled output: variable names, comments, higher-resolution art | We work from the SWFs as planned |
| 3 | Which portal features should the web version keep? Highscores, the 12 awards, avatar head, "more games" and wallpaper buttons, login | Decides Phase 7 | Local highscores and awards, default avatar, no outbound links, no login. **Awards: local, on your word (6 December), DV11** |
| 4 | Should the publisher's logo and name stay on the screens? | Rights and look | I ask again before Phase 7 |
| 5 | Do you still have a Flash Player projector? | The best possible reference for feel and timing | **Answered 3 December 2026:** yes, Flash Player 30 (`docs/reference-run.md`). The game runs in it with a trust file for its folder |
| 6 | Desktop browsers only, or touch devices too? | The game needs arrow keys, mouse aim and wheel | Desktop only |

---

## 4. Key decisions

### 4.1 Stack: TypeScript, Vite, PixiJS 8, and a small Flash-compatibility layer written for this game

- **TypeScript (strict)** because AS3 maps onto it almost line for line: classes, interfaces, typed fields,
  getters and setters, packages as folders.
- **PixiJS** because its display tree (containers, sprites, masks, filters, blend modes) is the closest mainstream
  match to Flash's display list. Physics is Box2D, so an engine with its own physics adds nothing.
- **A compatibility layer** exposing only the Flash API the game really calls, with Flash's names, units and
  ordering. Ported game classes then keep the same calls as the AS3, which is what makes them reviewable line by
  line. Its scope is fixed by a usage census (Phase 2), not by guesswork.

**Decision gate.** The stack is confirmed by a time-boxed spike in Phase 2. If the spike shows that the bitmap
drawing or text parts of the layer cost too much, the display layer switches to **OpenFL's npm package**
(a maintained reimplementation of the Flash API that ships TypeScript declarations), and the ported game code
stays the same.

### 4.2 Port method: structure-preserving translation

One TypeScript file per AS3 class, same names, same folder tree, same method order. No refactoring, renaming of
members, or improvements while porting. Anything that must differ is logged in `docs/deviations.md` with the
reason. Improvements come after the parity sign-off, as separate work.

### 4.3 Time and the game loop

Game logic runs on a fixed 60 Hz tick, like the Flash stage, regardless of the monitor's refresh rate.
`getTimer`, `Timer` and `setTimeout` run on that game clock instead of wall-clock time, so pausing, tab switching
and tests behave predictably. This is a deliberate deviation and is recorded as one. How the original computes
its physics step (`GameWrapper.step`, `WorldStepDetails`) is read in Phase 2 before this is final.

### 4.4 Art

Bitmaps go into texture atlases. Timelines are converted from the SWF's own structure into JSON and replayed by
the timeline player: placements, matrices, colour transforms, masks, blend modes, filters, labels, child names.
Vector shapes, static text, buttons and morph shapes are rasterised at build time. Lossless masters stay in the
repository; the shipped format is chosen by measured size and a pixel comparison against the masters.

The canvas keeps the 600x600 stage and scales to fit the window with letterboxing. The art is bitmap at its
original size, so a large window looks softer, as it did in Flash. Sharper art would need your source renders.

### 4.5 Audio

MP3 streams are copied out unchanged. Sounds that loop are trimmed to the exact sample counts stored in the SWF,
because browsers do not loop MP3 seamlessly on their own. (Changed in Phase 3: the runtime trims the decoded
sound with the seek and sample counts the pipeline records, instead of shipping trimmed copies. Same samples,
much smaller files; see `docs/asset-pipeline.md`, Sounds.) Playback goes through a wrapper that mirrors
`Sound` / `SoundChannel` / `SoundTransform`, on Web Audio, unlocked by the first click on the start screen.

### 4.6 Physics

`box2dweb` is a JavaScript conversion of Box2DFlash 2.1a, the library compiled into the game. Before adopting it:

1. Compare class and member lists and the `b2Settings` constants against the decompiled copy.
2. Diff the decompiled Box2D against the upstream Box2DFlash source to find any local patches, and carry those over.
3. Check the licence of the exact copy that gets vendored (upstream Box2D is zlib-licensed; one npm repackaging
   lists a different licence).

**State, 3 December 2026: steps 1 and 2 are done, as comparisons of text. Nothing has been run or vendored.**

- Step 2, first half (Phase 1, `reports/box2d/box2d-vs-upstream.md`): the game's Box2D is Box2DFlash 2.1a
  with two changed methods and nothing else.
- Steps 1 and 2, the library (`reports/box2dweb/box2dweb-vs-game.md`, made by `tools/box2dweb_compare.py`):
  `box2dweb` 2.1.0-b, downloaded into `.tools/` (`docs/toolchain.md`), against the game's code.
  - **781 of 786 method bodies are the same code**, statement by statement and with the same grouping of
    operations. Classes, base classes, methods, parameters and their default values: no difference.
    80 of 81 number constants are the same.
  - **Four edits to `box2d.js` make the library's code the code of the game.** They are in
    `tools/box2dweb_differences.json` as line edits; the tool applies them to a copy and finds nothing left
    but two bodies that are the same code written differently (read by eye). The four:
    1. `b2ContactFactory.Create`: the game's first change (table below). The library has the 2.1a code.
    2. `b2World.SolveTOI`: the game's second change. The library has the 2.1a code.
    3. `b2DynamicTree.RayCast`: here the library is **not** 2.1a. It recomputes the box around the rest of
       the ray only if the callback returned a fraction above 0; the game always does. The game does not
       call this method (its ray casts are `b2Fixture.RayCast`), so this one is for sameness, not for
       behaviour.
    4. `b2Settings.b2_polygonRadius` is NaN in the library (it is worked out one line before the constant
       it reads is set) and 0.01 in the game. Nothing reads it, so no effect; the edit swaps two lines.
  - **Not in the code, but in how JavaScript starts values:** the library gives 45 fields of type int, uint
    or Boolean no starting value where the game starts them at 0 or false. Four of them are never set at
    all and are NaN in the library where the game counts: `b2Distance.b2_gjkCalls`, `b2_gjkIters`,
    `b2DynamicTreeBroadPhase.m_proxyCount`, `b2ContactRegister.poolCount`. They are counters; nothing
    decides by them. For the other 41 the comparison cannot tell whether they are set before they are first
    read; the report lists how each is read. **This is the open risk of adopting the library**, and the
    place where a test against the original is needed (Phase 4).
  - `b2DebugDraw` is replaced in the library by a version for the HTML canvas; its method bodies are not
    compared. By name and number of parameters the library's version has every one of the 28 public members
    of the game's (`reports/box2d-types/box2d-types.md`). The game has code that uses it:
    `GameWrapper.initDebugDraw` and a `DrawDebugData()` call in `GameWrapper.step`. Both sit behind the
    private field `_renderPhysics`, which starts as false and which no code in the decompile sets (read
    from the code). So the released game does not draw with it, and the port needs it only as a
    development aid. `b2OBB` is missing in the library and used by nothing.
  - The comparison reported all 12 faults planted in a copy of `box2d.js`.
- Step 3, the licence: `box2dweb`'s `package.json` says "other"; its README and the top of `box2d.js` carry
  the zlib notice. Changed copies have to be marked as changed. Still to do when the copy is vendored.
- The TypeScript descriptions (`reports/box2d-types/box2d-types.md`, made by `tools/box2d_types_compare.py`):
  `@types/box2d` 0.0.39, a hand-written file, against the library, the game's Box2D and the game's own code.
  - **Everything the game's own code was found to use is described and is in the library**: 124 different
    members of 23 Box2D classes in 668 places, each with a number of values the descriptions allow. The
    seven game classes built on a Box2D class (`WorldContactListener`, `AABB`, `FixtureDefinition` and the
    four built on it) fit too. So the descriptions can be used as they are for the game code.
  - The descriptions are **not exact** beyond that, so they are not to be trusted for code that is not a
    port of the game's own: 10 things described that the library does not have or never sets (three are
    slips in a name: `b2ContactID.Key`, `b2ManifoldPoint.m_localpoint`, `b2Shape.startsInsideCollide`),
    2 methods with a parameter missing (`b2ContactFilter.RayCollide`, `b2PulleyJointDef.Initialize`),
    4 fields with a wrong type (`b2Sweep.t0`, `b2ContactImpulse.normalImpulses` and `tangentImpulses`,
    `b2EdgeChainDef.vertices`), 10 types narrower and 7 looser than the game's, 11 public members and 23
    internal classes not described. The game's own code uses none of the wrong ones. Two of the looser
    ones it does use (`b2Fixture.SetFilterData`, `b2PolygonShape.SetAsVector` take `any`): they compile and
    check less.
  - Limits: a use counts only where the tool could follow the types in the decompiled code. Names that only
    Box2D classes have occur 418 times in the game's code; 391 were followed, and the other 27 are names
    that Flash classes have too (`a`, `b`, `c`, `parent`, `w`) in files that name no Box2D class that has
    them. For names that game classes share with Box2D (`x`, `y`, `position` and 30 more) 1,197 places could
    not be followed, 1,116 of them `x`, `y` and `length`; these are not checked. The TypeScript
    compiler will check all of it when the code is ported; this comparison only says not to expect trouble.
  - The comparison reported all 8 faults planted in a copy of the descriptions.
- **Not compared: any behaviour.** Equal code is not equal results: the maths functions of the browser may
  differ from Flash's in the last digit.

The game's two changes, which the vendored library must have (edits 1 and 2 above):

| Method | What the game does differently from 2.1a | Why it matters for the port |
|---|---|---|
| `b2ContactFactory.Create` | After looking for a recycled contact under (shape type of A, shape type of B), it looks a second time under (type of B, type of A) and hands that one out with the two fixtures swapped. The contact made new when both pools are empty comes from that second entry too | Read from the code, not tested: for two shapes of **different** types the result is the one 2.1a gives, only recycled contacts are found in more cases. For two shapes of the **same** type a new contact gets its fixtures in the opposite order to 2.1a, and a recycled one in 2.1a's order. Which fixture is A and which is B reaches the game: `WorldContactListener` passes `GetFixtureA()` and `GetFixtureB()` on in that order. So the library has to behave the same |
| `b2World.SolveTOI` | It counts the rounds of the time-of-impact loop that run to their end, and leaves the loop once the count is above 2,000. 2.1a has no limit | A guard against a frame that never ends. Without it the port could hang where the original does not; with a different limit a frame of that kind would end in another state |

When the library is vendored (Phase 4):

1. Take `box2d.js` of `box2dweb` 2.1.0-b with the four edits of `tools/box2dweb_differences.json` applied,
   marked as changed (the zlib licence asks that altered versions are marked). `tools/box2dweb_compare.py`
   writes exactly the copy it compared and found equal when called with `--write-edited <new file>`.
2. Decide what to do about the fields without a starting value: either give all 45 their 0 or false in the
   vendored copy (a fifth, mechanical edit, which makes the question go away), or show by test that it does
   not matter. The first is the safer one.
3. A test for each of the game's two changes that fails without it: for `Create`, the order of the fixtures
   of new and of recycled contacts for same-type and mixed-type pairs; for `SolveTOI`, that the loop ends
   at the limit. And the constants test already planned.
4. `b2DebugDraw`: not needed by the released game (see above). If wanted as a development aid, the
   library's version takes the drawing context of a canvas where the game hands over its renderer sprite.
5. `@types/box2d`: use as it is. Where the port needs one of the members it describes wrongly or not at
   all (listed in `reports/box2d-types/box2d-types.md`), correct that line in a vendored copy of the file
   instead of casting around it.

**Vendored, 3 December 2026 (Phase 4):** `game/src/vendor/box2dweb/` (how it was made: its `README.md`).

- Items 1 and 2: the four edits, then the fifth (all 45 fields start at 0 or false), by
  `tools/box2dweb_vendor.py`; the file is an ES module and carries a notice under the zlib text that it is
  altered (step 3, the licence).
- Item 3: `game/tests/unit/box2d.test.ts`, 31 tests: the 23 `b2Settings` constants, mixing, the starting
  values, and the game's two changes. Each change test fails (or hangs) on the unedited library; checked.
- Item 4: `b2DebugDraw` not wired up (not needed by the released game).
- Item 5: `@types/box2d` copied unchanged; no line needed correcting yet.
- Still open: behaviour against the original (equal code is not equal results); Phase 5 compares the feel.

### 4.7 Portal replacements

A `services` module with the same entry points the game calls, implemented locally: highscores, awards and play
count in browser storage; the bundled default avatar bitmap; no site lock, tracking, ads, login or multiplayer.

### 4.8 What counts as "the same as the original"

| Tier | Reference | Used for | Needs the original running? |
|---|---|---|---|
| 1 | Decompiled source and P-code | Behaviour: every ported class is reviewed against it | No |
| 2 | Frame renders exported by the decompiler | Art: pixel comparison of every symbol and frame | No |
| 3 | The original running locally (Ruffle, or your projector), plus the 600x600 gameplay screenshot in the second copy | Feel, timing, audio, effects, HUD layout | Yes, except for the screenshot |
| 4 | Your play-test | Final judgment at each milestone | No |

Tiers 1 and 2 are the backbone because they do not depend on getting a 2010 portal game to start offline.
Ruffle's AS3 support is still incomplete, so whether tier 3 works is a Phase 2 test, not an assumption.
Phase 2 result: Ruffle does not get past the portal, but your projector runs the game (`docs/reference-run.md`).

### 4.9 Alternatives considered

| Option | Why not the main route |
|---|---|
| Run the SWFs in Ruffle | Not a rewrite. Still the reference player |
| Recompile the AS3 against OpenFL (Haxe, or AS3 via Royale) | Fastest way to a running build, but the result lives on a niche toolchain. Kept as the fallback if the rewrite stalls |
| Phaser | Adds scenes and physics the game does not need |
| Idiomatic rewrite without a compatibility layer | Every class would be redesigned, so nothing could be checked against the source |

---

## 5. Tools

| Tool | Used for | On this PC | Source |
|---|---|---|---|
| JPEXS Free Flash Decompiler 26.6.0 (`ffdec`) | Decompile AS3, export P-code, images, sounds, fonts, shapes, frame renders, SWF-to-XML | Installed in `.tools/jpexs/26.6.0/` | github.com/jindrapetrik/jpexs-decompiler (releases) |
| Java 17 | Runs JPEXS (its Java requirement is checked at install) | Installed (OpenJDK 17.0.12) | |
| Python 3.13 | Inventory, reconciliation and census scripts | Installed (3.13.7) | |
| Node.js 24, npm 11 | Build, tests, asset pipeline | Installed (24.11.0 / 11.6.1) | |
| Git | Version control, baselines, milestones | Installed (2.45.2) | |
| ffmpeg 9.1 | Sample-exact audio trims, reference video capture | Installed in `.tools/ffmpeg/9.1/` | github.com/GyanD/codexffmpeg (the Windows builds ffmpeg.org links to) |
| Ruffle nightly 2026-12-02 (desktop and web builds) | Running the original as a reference | Installed in `.tools/ruffle/nightly-2026-12-02/` | github.com/ruffle-rs/ruffle (releases) |
| TypeScript 6.0.3, Vite 8.4.1 | Language and bundler | Installed in `game/` (TypeScript 6, not 7: see `docs/toolchain.md`) | npm |
| PixiJS 8, pixi-filters | Rendering, glow and colour-matrix filters | npm | pixijs.com |
| box2dweb, `@types/box2d` | Physics | npm or vendored copy | npmjs.com/package/box2dweb |
| AssetPack (or free-tex-packer), sharp | Atlas packing, image conversion | npm | |
| Vitest 5.1.2 | Unit tests | Installed in `game/` | npm |
| Playwright 1.65.2, pixelmatch | Headless browser smoke tests and render comparison | Playwright installed in `game/`, its test browser in `.tools/ms-playwright/`. pixelmatch comes with the parity tests | npm |
| ESLint 10.16.0, typescript-eslint 8.74.0, Prettier 3.10.1 | Static checks, circular-import rule | Installed in `game/`. The circular-import rule is added in Phase 2 | npm |
| OpenFL (npm) | Fallback display layer only | Not installed unless the gate says so | npmjs.com/package/openfl |

Downloaded tools go into `.tools/` inside the project and are git-ignored, so nothing else on the PC changes.
**I ask before every download, stating file, source and size.** Exact versions, download checksums and the
commands are in `docs/toolchain.md`.

---

## 6. Project layout

```
RoboRampage/
  PLAN.md               this plan, with the status table kept current
  original/             the game as distributed, read-only, with SHA256SUMS and a README on where each part came from
    site/               the 32 SWFs in the portal's folder layout; the game is in games/robo-rampage/es/,
                        with waves.json placed in its assets/ folder
    archive-item/       cover art and gameplay screenshot from the second copy
    extras/             the wallpaper pack
  extracted/            decompiler output: AS3, P-code, images, sounds, fonts, shapes, XML, frame renders.
                        Generated. Never edited by hand
  reference/            recordings and screenshots of the original running, with notes
  tools/                scripts: inventory, extract, reconcile, censuses, timeline converter, parity checks
  reports/              generated reports: inventory, reconciliation, decompile health, parity
  docs/                 architecture.md, port-map.csv, api-census.md, decisions.md, deviations.md, toolchain.md
  game/                 the new web game
    src/flash/          compatibility layer (display, events, geom, media, text, utils)
    src/runtime/        timeline player, asset library, game loop, input, audio, storage
    src/box2d/          physics library and types
    src/game/           ported game code, same package tree as the AS3
    src/services/       local replacements for portal features
    public/assets/      built atlases, timelines, audio, fonts, waves.json
    tests/              unit tests, asset parity, smoke tests
  .tools/               downloaded tools, git-ignored
```

Hand-written files and generated files never share a folder. That is what keeps a re-run of the pipeline from
overwriting work, and a manual edit from being lost on the next run.

---

## 7. Workflow

Each phase has a gate. Work does not move on until the gate passes or we agree in writing to skip part of it.

### Phase 0: setup and safety net

1. `git init`, `.gitignore`.
2. Copy into `original/`, unchanged: the SWFs from the first zip, and `assets/waves.json`, the cover art and the
   gameplay screenshot from the second. Write `SHA256SUMS`, verify against the hashes in section 2 and in the
   inventory, mark read-only. The zips themselves are only ever read.
3. Install JPEXS, ffmpeg and Ruffle into `.tools/` (asked one by one). Record versions in `docs/toolchain.md`.
4. Create the `game/` skeleton: Vite, strict TypeScript, ESLint, Vitest, Playwright, an empty 600x600 canvas, and
   `npm run check` (types, lint, unit tests, parity, smoke).

**Gate:** hashes match, `npm run check` is green on the empty project.

**Result, 3 December 2026: gate passed.**

- `original/` holds 36 files (32 SWFs, `waves.json`, two images, the wallpaper pack). Both zips matched the
  checksums recorded in section 2 before anything was copied; the copies match `SHA256SUMS` by two independent
  programs, and the 32 SWFs match the inventory. The checker was shown to report a changed, a missing and an
  extra file on a scratch copy.
- JPEXS 26.6.0, Ruffle nightly 2026-12-02 (desktop and browser builds) and ffmpeg 9.1 are in `.tools/`, each
  download verified against its published SHA-256, and each tool answers with its version.
- `game/` is in place and `npm run check` passes: type check, lint with type information, format check, 6 unit
  tests, 1 browser smoke test. Every one of the five checks was shown to fail on a planted fault.
- Different from the plan: `npm run check` has **no parity step yet**, because there is nothing to compare
  until Phase 3. The circular-import lint rule is added in Phase 2 with the port conventions.
- Also brought in: `RoboRampageWallpapers.zip`, which was in the project folder, now `original/extras/`.
- Not done here on purpose: nothing was decompiled, and Ruffle has not yet been asked to play the game.

### Phase 1: extract and decompile

1. One script runs JPEXS over the 16 game SWFs and writes into `extracted/`: scripts as AS3 **and** as P-code,
   images as PNG, sounds as MP3, fonts as TTF, shapes/text/buttons/morphs as SVG, the symbol-class table, the full
   tag structure as XML, and frame renders of every sprite (the tier 2 reference).
2. **Reconcile** against the inventory: 572 classes, 1,068 images, 80 sounds, 258 sprites, fonts. Two independent
   readers of the same files must agree. Every mismatch is explained or fixed before continuing.
3. **Decompile health report**: every method that failed, timed out, or came out unstructured, listed per class.
   Those get ported from P-code later, with extra review.
4. Run the extraction a second time into a scratch folder and compare hashes. It has to be repeatable.
5. Compare the decompiled Box2D with upstream (4.6).
6. Commit `extracted/` as the baseline.

**Gate:** reconciliation at 100%, health report read, repeatability check passes.

**Result, 3 December 2026: gate passed, steps 5 and 6 done.**

- **Extraction.** `tools/extract_swfs.py` runs the decompiler 129 times over the 16 SWFs (3 minutes) and wrote
  8,746 files, 217.6 MB, into `extracted/`: 793 script files as ActionScript and as P-code, 1,068 bitmaps,
  80 sounds, 8 fonts, 1,151 shapes, 2 morph shapes, 31 texts, 6 buttons, 16 symbol tables, 16 XML dumps, and
  4,700 frame renders of 258 sprites (95 MB). Every run ended with exit code 0 and an empty error stream.
- **Reconciliation: 100%.** 453 checks, 448 match, 5 differences covered by written rules, 0 mismatches
  (`reports/reconcile/`). Three readers agree: the inventory, a second reader written for this
  (`tools/swfread.py`), and the decompiler's files. Checked item by item: 771 classes (572 in the main SWF)
  with all 6,228 members by kind and name; the bytecode of all 5,544 method bodies in the XML, byte for byte;
  every sound, byte for byte against the SWF; the size of every bitmap; every character of every font; every
  sprite frame. The explained differences: 594 script files for 572 classes (a file is a script, and 23
  scripts hold a function, constant or namespace); the font `_sans` has no glyphs and so no TTF; one empty
  `-1.wav` for a stream header without data; the symbol table lists both linkage tags.
- **Decompile health: nothing failed.** 0 methods failed, 0 timed out, 0 came out unstructured, in 793 script
  files (`reports/decompile-health/health.md`, read in full). So nothing has to be ported from P-code for
  that reason. The P-code itself was checked against an independent disassembly of the original bytes,
  153,453 instructions: 5,445 of 5,544 method bodies are identical. The rest are four deviations of the
  decompiler, each listed with its places:
  1. Negative zero is printed as `0`, in one method: `CrazyGunBuilder.getHeadFixture` has
     `new Point(0.53, -0)` and `new Point(-0.53, -0)`. It has to be ported as `-0`.
  2. 19 anonymous functions have no P-code in the export, 6 of them in `b2World`. Their ActionScript is
     there; their P-code was written from the bytes into `anonymous-functions.pcode.txt`.
  3. Names like `developerServer#1` in 7 files of portal and library code. None in the game code.
  4. 110 unreachable jumps are shown with another target. No effect on the port.

  Every string constant (1,858) and every pooled number (713) that the bytecode pushes is present in the
  decompiled source of its script. Not shown by any of this: that each statement was reconstructed
  correctly. The P-code is the reference when a method looks wrong.
- **Repeatable.** Three runs, one of them an hour before the other two, gave 8,747 byte-identical files
  (`reports/extract/repeatability.txt`).
- **The checks can fail.** `tools/selftest_phase1_checks.py` plants 31 faults in a copy (a deleted bitmap, a
  cut frame, one flipped bit in a sound, one changed byte of bytecode, a method that failed to decompile,
  altered P-code, a lost string and so on) and tests in 37 rows that each is reported by the check meant for
  it. All 37 are (`reports/selftest/selftest.md`).
- **Trap 20 is answered** (section 9): field initialisers are compiled before `constructsuper`. New on top of
  that: 51 constructors of derived classes run statements of their own that use `this` before `super(...)`,
  directly or through an unqualified name, which JavaScript does not allow
  (`reports/decompile-health/constructor-init-order.md`).
- **For later phases.** A frame render does not say where the sprite's origin is inside the picture; Phase 3
  has to take that from the SWF. Decompiled files have CRLF line ends. The `[Embed(...)]` line above 232
  classes is written by the decompiler and is not in the SWF. More in `docs/extraction.md`.
- **Different from the plan.** All commands of Appendix A work as written; the script adds two text exports.
  One documented option crashes this build and one silently ignores some settings (Appendix A).
  `original/` matched its checksums before and after the work: 36 of 36 files.
- **Box2D (step 5): Box2DFlash 2.1a with two changed methods** (`reports/box2d/box2d-vs-upstream.md`, made by
  `tools/box2d_compare.py`). Upstream is `Box2DFlashAS3 2.1a.zip` from the SourceForge project `box2dflash`,
  downloaded with your OK (582,172 bytes, SHA-256 in `docs/toolchain.md`).
  - All 92 Box2D classes of the game exist upstream. 16 upstream classes are not in the game; the compiler
    leaves out what the program does not use.
  - Against the bytes of the SWF: base classes, interfaces and all members with their types, parameters and
    default values, 668 fields with their starting constants: no difference. The version string is "2.1alpha"
    on both sides.
  - 812 method bodies: 798 are the same as upstream statement by statement, 12 are the same code written
    differently by the decompiler (each read by eye), and 2 are changed:
    1. `b2ContactFactory.Create` looks for a pooled contact a second time, under the swapped pair of shape
       types, with the two fixtures swapped.
    2. `b2World.SolveTOI` counts the rounds of its loop and leaves it once the count is above 2,000.
  - Both changes are written in the report as edits to the upstream file. The tool applies them to a copy
    and gets the game's code, so they are the whole difference. Where they come from is not known: a later
    upstream revision or the game's developers.
  - **For 4.6:** the JavaScript physics library has to be checked for these two changes, and they have to
    be carried over where it lacks them. Section 4.6 now says what each change does and how to carry it over.
  - Licence: zlib, with the notice in 105 of the 109 source files.
  - The comparison reported all 11 faults planted in a copy of the upstream source. What it does not see is
    listed in the report (mainly: where brackets are).
  - By-product: for 798 method bodies the decompiled ActionScript equals original source statement by
    statement. That is the first check of the decompiler's ActionScript against known source.
- **Baseline (step 6).** `extracted/` (8,747 files) is committed on the owner's word, 3 December 2026, on
  branch `setup/phase-0`, in one commit with the Phase 1 tools, reports and docs ("Phase 1: extract and
  decompile ..."). `.gitattributes` keeps the files byte-identical; `extracted/SHA256SUMS` lists every file.
  The decompiler's raw logs (`reports/extract/raw/`) are not in Git.

### Phase 2: understand the game, then decide

1. **Reference run.** Try the original in Ruffle from a local web server, with the asset SWFs and `waves.json`
   beside it, both the game SWF on its own and through `gameloader.swf`. The code contains `127.0.0.1`, which
   suggests local runs passed the site lock; this is tested, not assumed. The second copy is an Internet Archive
   item set up to run in Ruffle straight from the game SWF, which suggests the loader is not needed. That is a
   lead, not a result.
   If it runs, record video and screenshots per screen, enemy and weapon into `reference/`. If not,
   write down why and rely on tiers 1, 2 and 4.
2. **Architecture notes** (`docs/architecture.md`), read top-down from the code, each statement citing its class:
   boot sequence, what runs each frame and in which order, world/actor/gadget model, renderer and sprite
   controllers, state machines, wave system, audio pools, awards, persistence.
3. **API census**: every Flash API member the game code uses, with call-site counts. This is the exact scope of
   the compatibility layer.
4. **Trap census**: per class, how many of the risky constructs from section 9 it contains.
5. **Port map** (`docs/port-map.csv`): one row per original class with size, category (port, replace, drop),
   target file, dependencies, trap counts and status. The order of work comes from the dependency graph.
6. **Data formats**: the meaning of every `waves.json` field, from `WaveLoader` and `WaveCreator` (the open
   questions in 2.6); saved-data contents; the awards list; the `GlobalSettings` constants.
7. **Spike** (time-boxed, throwaway code): play `boss.swf` (the heaviest timeline: 1,133 frames, 400 tween steps)
   and the main menu through a prototype timeline player, pixel-compare with the frame renders, and prototype the
   two riskiest `BitmapData` users (terrain drawing, `Rasterizer`). Then decide the stack (4.1).

**Gate:** you read the architecture notes and the port map summary and confirm they match the game you know.
Stack decision recorded in `docs/decisions.md`.

**Result, 3 December 2026: gate passed on your word (architecture notes, port map summary and the stack decision
confirmed). Steps 2 to 7 done; step 1 blocked.**

Two items other sections assign to Phase 2 were not done. They carry over to Phase 4, where the code they serve
is written:

- **Flash's per-frame sequence** (section 9, trap 7): playhead advance, `enterFrame`, child construction, frame
  scripts, render, and when `Timer` events fire. It is to be looked up in Adobe's documentation. It is open in
  `docs/architecture.md` ("To check").
- **The port conventions and the circular-import lint rule** (Phase 0 result): not added yet.

- **Reference run (step 1): works in your projector, not yet recorded in full.**
  - Ruffle: the original stops on its loading screen in both builds. Outside a Flash projector, `Main.init` waits
    for the player's avatar from the Miniclip portal, which no longer exists.
  - Your Flash Player 30 projector skips the avatar.
    - The SWF asks for network access, so the standalone player puts it in a sandbox that may not read local files.
    - With a FlashPlayerTrust file for the game's folder (added on your word), it starts: main menu, gameplay, save
      file.
    - After game over it waits on "PREPARING" for the offline high-score service.
  - Captures of the menu and the first seconds of play, and the save file, are in `reference/projector/`.
  - You played one game (374 FT) with the window recorded: `reference/projector/play-01.mkv`, 600×600, 60 fps,
    5 min 49 s, video only, with credits and main menu.
  - Not done yet:
    - sound;
    - the high-score and pause screens;
    - a second game, which would show the record message.
  - A Windows Firewall rule blocks the projector's outside connections.
  - Details, every change made outside the project, and the outside requests of the Ruffle runs are in
    `docs/reference-run.md`.
- **Architecture notes (step 2):** `docs/architecture.md`, every statement citing its class. It covers boot, the
  per-frame order, world and actors, collisions, input, weapons, terrain, renderer and camera, effects and
  particles, state machines, waves, audio, HUD and screens. Class and member citations were checked against the
  decompiled code by script.
- **API census (step 3):** `reports/census/api-census.md`. The game code uses 259 members of 66 Flash classes in
  4,233 places, and 188 members of library and portal code in 820 places. The reader agrees with the bytecode
  for all 572 classes. Uses behind untyped values are not counted, so these are lower bounds.
- **Trap census (step 4):** `reports/census/trap-census.md` and `.csv`, traps 1 to 18 and 20 per class.
- **Port map (step 5):** `docs/port-map.csv` (572 rows) and the summary `docs/port-map.md`: port 309,
  replace 135, drop 128; 15,390 lines of code to port. Dependency levels 0 to 19; one cycle group of 81 classes
  (all robots, weapons, `HeroController`) at level 12.
- **Data formats (step 6):** `docs/data-formats.md`: every `waves.json` field (including two quirks: the enemy
  digits are read one place off, and fractions of `time` are dropped), saved data (`finishGame` overwrites the
  high score even when the new score is lower), the 12 awards, score and the `GlobalSettings` constants.
- **Spike (step 7):** done with PixiJS 8.23.0 (downloaded on your word, `docs/toolchain.md`). Throwaway code in
  `spike/`; the results and the proposed stack decision are in `docs/decisions.md`.
  - A timeline player on PixiJS played every frame of every sprite of `boss.swf` (1,133 frames) and of the
    main SWF (1,156 frames). It was compared with the frame renders of Phase 1.
    - Boss: average difference 1.0 out of 255, and 44 of 45 frame sizes equal.
    - The main menu matches by eye (12.1); its animated robot scores 0.05.
    - Not explained: the HUD weapon bars and the loading screen differ from the decompiler's renders.
  - Terrain drawing and the debris bitmap layer were reproduced with PixiJS. They match a Canvas 2D version of
    the same Flash steps.
  - No reason was found to switch to OpenFL. Seven additions to the plan came out of it, among them:
    - non-smoothed bitmap fills;
    - PixiJS's `unsafe-eval` add-on for a strict CSP;
    - the back buffer for overlay;
    - our own glow filter.

### Phase 3: asset pipeline

1. Bitmaps into atlas pages (2048 px maximum, padded), keyed by SWF and character id. The twelve 610x600
   background slices stay separate images.
2. Timeline converter: SWF XML to JSON. It **stops with an error** on anything it does not expect (a bitmap fill
   that is scaled, rotated or tiled; an unknown tag; a filter other than Glow) instead of guessing.
3. Vector shapes, static text, buttons, morph shapes rasterised into the atlas.
4. Fonts for the 11 dynamic text fields.
5. Audio manifest (name, rate, sample count) and trimmed loop versions (trimmed at run time instead: see 4.5).
6. The 10 frame scripts decompiled and expressed as timeline metadata.
7. Asset manifest: linkage name to kind to files. It must equal the SWFs' symbol tables.
8. **Parity test**: a headless browser renders every symbol and frame with the real timeline player and compares
   it with the tier 2 renders. The report shows the worst offenders as thumbnails.

**Gate:** manifest covers 100% of symbols; parity report green, or each exception explained; pipeline repeatable;
you look through the contact sheets.

**Result, 3 December 2026: gate passed on your word. Steps 1 to 8 done.** Details are in
`docs/asset-pipeline.md`.

- **Run:** `python -I -u tools/assets_pipeline.py build` (convert, rasterise, pack, check) and `check` (build again
  elsewhere and compare). It reads only `extracted/` and `original/`.
- **Survey:** 1,151 shapes. 979 are a bitmap placed 1:1, cropped by 1 px, or turned by 90°: shipped as the
  bitmap. The other 172 (tiled, mixed, vector) are rasterised.
- **Converter (step 2):** every SWF to `<swf>.json`, format 1. It stops on anything outside the list of what the
  SWFs use (only Glow filters; overlay, screen, multiply and add blends; 5 frame labels).
- **Rasters and atlases (steps 1, 3):** 390 rasters from the decompiler's SVG, drawn by headless Chromium at the
  largest scale the timelines use (up to 2.75×); the two morph shapes get one per ratio used (99 each). MaxRects
  pages with 2 px edge padding: 3 for the main SWF, 1 for each asset SWF. The twelve background slices stay
  separate images.
- **Fonts (step 4):** the decompiler's TTFs; each one maps every character of its code table. `_sans` is a device
  font.
- **Sounds (step 5):** the 80 MP3s unchanged, with seek, sample count, total and, for the two with a LAME header,
  the gapless trim. Chromium and ffmpeg decode all 80 to the same length. Loops are cut from the decoded buffer at
  run time (4.5).
- **Frame scripts (step 6):** 9 classes call `stop()` on their last frame, written as `"stop"` on the sprite; one
  empty script; nothing else.
- **Manifest (step 7):** 234 linkage names (sprite 131, sound 80, bitmap 22, font 1), equal to the 16 symbol
  tables; `tools/asset_check.py` also checks every file, texture and hash.
- **Parity test (step 8):** the game's own timeline player (`game/src/runtime/timeline/`, PixiJS 8.23.0) against
  the decompiler's frame renders: 258 sprites, 4,700 frames, no errors. 183 score 2 or less (out of 255). The 75
  above are explained in four groups: text fields not drawn yet (18), glow edges (16), unsmoothed bitmaps picked
  by a different pixel, rasters antialiased differently. Three player bugs were found and fixed (premultiplied
  pages, blend-mode inheritance, overlay over transparent pixels).
- **Repeatable:** `check` gave 135 of 135 files identical.
- **For Phase 4:**
  - multiply over transparent pixels needs a blend filter like the overlay one;
  - text fields, button states and the per-frame order are not in the player yet;
  - which pixel Flash picks for unsmoothed bitmaps is to be checked against the projector.
- **PixiJS** comes from the unpacked copy in `.tools/pixi/` through a Vite alias, not from npm. Installing it
  with npm is a download that needs your word (`docs/toolchain.md`).

### Phase 4: runtime foundation

Compatibility layer built to the API census (events, display, geometry, timeline player, drawing, bitmap helpers,
text field, sound, clock and timers, saved data, input), each part with unit tests written from Flash's documented
behaviour and the trap list. Physics library vendored with a constants test. Fixed-tick game loop. Asset library
with a name-to-class registry. A development overlay showing frame rate, tick count and any error.

**Gate:** unit tests green; a test page plays one clip from each asset SWF with its labels and named children.

**Result, 3 December 2026: gate passed** (you played the test page the same day). `npm run check` passes: typecheck, lint, format,
no import cycles (76 modules), 125 unit tests, 2 smoke tests.

- **Test page (the gate):** `game/asset-test.html` (`npm run dev`, then `http://127.0.0.1:5317/asset-test.html`).
  One cell per SWF, 16 in all, each with a clip made through the registry (`getDefinitionByName`) and played by
  the game loop. The panel lists the clip's labels and its named children two levels down, and checks them: a
  label takes a fresh copy to its frame, a named child is reachable by `getChildByName` and as a property. Any
  symbol of the SWF can be put in the cell; the audio SWF has no clips, its 78 sounds play from buttons. The
  smoke test `tests/smoke/asset-test.spec.ts` checks all of it in headless Chromium.
  - Result: 16 of 16 SWFs load, 234 classes registered (the 234 linkage names), all 80 sounds decoded, every
    label and named child checked passes, no errors.
  - Few clips have labels: of the 16 shown, only `MainHud.buttonPause` has any (`pause`, `play`).
- **Flash layer** (`game/src/flash/`, to the API census): events (capture, bubble, priorities, broadcast
  `enterFrame`), display list (twips, matrix, bounds, masks, hit tests, buttons), geometry, timeline player,
  drawing (`Graphics`), `Bitmap` and `BitmapData` (in a 2D canvas: `fillRect`, `copyPixels`, `draw`,
  `applyFilter` with `ColorMatrixFilter`), text fields with embedded fonts, sound (Flash's sample window, 32
  channels), `Timer`, `getTimer`, `setTimeout` and `dateNow` on the game clock, `SharedObject` on
  `localStorage`, keyboard and mouse, `Loader`, `URLLoader`, `ApplicationDomain`, the Adobe tweens
  (`game/src/fl/`). What the game uses but the layer leaves out calls `stub()` and shows on the overlay.
- **Physics:** box2dweb vendored with the game's changes (4.6, "Vendored").
- **Game loop** (`game/src/runtime/player.ts`): fixed 60 ticks a second in the order of
  `docs/architecture.md` ("Flash's frame sequence"), at most 4 ticks per animation frame (DV2).
- **Asset registry** (`game/src/runtime/assets.ts`): each loaded SWF's symbols registered under their names; a
  game class registered first is linked to its symbol (`docs/port-conventions.md`, "Classes linked to a library
  symbol"), every other symbol gets a generic class.
- **Development overlay** (`game/src/runtime/overlay.ts`): frame rate, tick, error count and the latest error,
  stubs used. On in `npm run dev`, or with `?dev` on the built game.
- **Checked in the browser:** embedded bitmaps have their pixels; `fillRect`, `copyPixels`, the colour-matrix
  filter and `draw` give the expected pixels; `letterSpacing` narrows text by the amount set. Trap 20: the
  development server and the production build both turn fields into assignments after `super()`, so a field
  without an initialiser stays unset.
- **Parity test** run again on the moved player: 258 sprites, 4,700 frames, no errors, the same score groups
  as before. Text fields are drawn now; `LoadingScreen` went from 77.0 to 70.1 in this run (cause not traced).
- **Carried over from Phase 2:** Flash's frame sequence looked up (`docs/architecture.md`); port conventions
  written (`docs/port-conventions.md`) and the import-cycle check added to `npm run check`.
- **Carried over from Phase 3:** multiply blend over transparent pixels now goes through its own filter; text
  fields, button states and the per-frame order are in the player. Still open: which pixel Flash picks for
  unsmoothed bitmaps (needs the projector).
- **Assumed, not documented by Adobe** (to check against the projector if a difference shows):
  - the order of one tick (`docs/architecture.md`);
  - a click over a shape inside a container goes to the nearest ancestor that takes mouse events;
  - `Sound.play(start, loops)` plays `max(1, loops)` times (the game passes only 0 and 16777215);
  - `Security.sandboxType` is `localTrusted`;
  - `BitmapData` truncates rectangles and points to whole pixels; `draw` ignores the source's visibility;
  - `Loader` sends one progress event at the end (`bytesLoaded = bytesTotal = 1`);
  - `antiAliasType` is kept but changes nothing in the drawing.
- **DV3** (a clip off the display list does not play): confirmed by you (`docs/deviations.md`).
- **Seen when you played the page:** the enemy symbols (Blimp, CrazyGun, DroneBopper, InsaneSaw, RoboMe) show
  every pose at once. That is the original asset: each stacks all its pose clips in one frame, and the game's
  sprite controllers (`CrazyGunSpriteCtrl.setDisplayObject`) take them apart and show one at a time.
- **Decision D2** (our own display tree, PixiJS only draws) is recorded in `docs/decisions.md`.
- **Headless Chromium** prints a GL driver warning ("GPU stall due to ReadPixels") from its own software
  compositor; the page calls `readPixels` zero times. The smoke tests ignore that one message
  (`tests/smoke/problems.ts`).

### Phase 5: vertical slice

Loading screen, main menu, start, RoboMe walking, jumping and flying on the terrain with camera and background,
machine gun, one enemy type, HUD, sounds, game over. Everything not yet ported is a stub that logs when called,
so a missing piece is never silent.

**Gate:** you play it. Movement speed, jump height, fire rate and camera are compared with the reference.
What this phase teaches goes back into this plan and the trap list **before** the bulk of the port starts.

**Result, 3 December 2026: built, gate open** (waiting for you to play it). `npm run check` passes: typecheck,
lint, format, import cycles (4 cycles, the largest of 4 modules, none used while loading; 399 modules), 147 unit
tests, 2 smoke tests.

- **What runs** (`npm run dev`, then `http://127.0.0.1:5317/`): the loading bar, the main menu with title music,
  Play, RoboMe walking, jumping and flying on the terrain with the camera and the parallax background, the
  minigun with its reload, the bazooka with its homing rockets, InsaneSaw and blimp waves, damage, smoke and
  explosions, the HUD (health, power, height, score, messages), the game-over sequence, and back to the main menu. Checked in the development build with sound off;
  no errors on the overlay.
- **Ported:** 294 game classes and interfaces, and 11 asset classes, under `game/src/game/` (`Main` and the
  screens, `GameWrapper`, the actor, physics, terrain, rendering, HUD, wave and statistics classes the slice
  needs, and since 5 December the bazooka, the blimp, the CrazyGun, the DroneBopper, the junk robots, the boss, the
  flamethrower and the tazer).
- **Stubs** (log once and show on the overlay): `GameWrapper.initDebugDraw`; `YoMeLoader.load`. The portal
  services are the local stand-ins (high scores since 5 December, DV6; `giveAward` as the game's offline
  `MiniclipServices`). Every weapon is ported.
- **Start-up path:** the projector is a standalone player (`Capabilities.playerType = 'StandAlone'`), so `Main`
  makes no `YoMeLoader`, adds the game screen at once and shows the main menu; the game screen's
  `AssetsProgressBar` is the loading screen. The port takes the same branch.
- **Audio** starts on the first key or click (browsers allow sound only after one, trap 16); the title music
  starts then.
- **What the port taught** (now in the trap list and `docs/port-conventions.md`):
  - trap 21: the runtime's own underscore fields clashed with game fields (`ScrollingBackground._depth`,
    `ModalTrap._stage`); renamed in the runtime;
  - trap 22: an override of only a getter or only a setter; three in the game (`UpgradeableGun.ammunition`,
    `TerrainSpriteCtrl.actor`, `BazookaAimCursorSprCtrl.actor`), all ported, and a scan of the decompile found no
    others;
  - trap 23: private names a base class uses too (`Explosion._radius`, `_velocity`);
  - trap 24: linked bitmaps ignore their constructor's size (`new TerrainTexture01(0, 0)` threw "Invalid
    BitmapData"); the asset registry now records each image's size;
  - trap 14 changed: the state machines (`RoboMeStateMachine` and its states) need import cycles, so the cycle
    check now allows cycles and fails only when something that runs while modules load joins two modules of one
    (tested with fixtures). Where a cast would close such a cycle, a type-only import and an unchecked cast;
  - statics read from assets (`ExplosionEmitter`, `SmokeEmitter`) are filled on first construction;
  - listeners added while a base constructor runs follow the `MainMenu` pattern (field set in `preSuper`, body in
    a method);
  - symbols the game extends or creates get a class in `game/src/game/assets/`; the HUD font is looked up by
    name.
- **Runtime additions:** mouse wheel (`MOUSE_WHEEL`, delta 3 per notch), `Capabilities.os`, `ExternalInterface`
  (not available, DV4 proposed in `docs/deviations.md`), linked bitmap sizes. `cast()` no longer turns the object
  into text for its error message; reads of the terrain surface check the index as a Flash `Vector` does.
- **Lint:** `no-useless-assignment` is off for the ported code, which writes ActionScript's defaults out on
  purpose. Locals the original computes and never reads stay, with a disable comment saying so.
- **Smoke tests** now run headless Chromium muted and on the GPU: in software rendering (SwiftShader) one menu
  frame took about 0.6 s and the page answered too slowly for the tests.
- **Development hook:** the development build puts the player on `window.__player`, so a test can step ticks
  when the page is in the background and gets no animation frames. Not in the production build.
- **Found when you played it (5 December):**
  - **The slice ends at wave 2.** The original's second wave (`waves.json`, difficulty 2) already brings
    blimps and the bazooka. The blimp stub creates nothing, but the wave still waits for its blimps
    (`WaveManager.removeRequiredActor` only counts actors that exist), so the game never moves on: a softlock.
    The bazooka is picked up and selected, and firing it reaches its stub. Both are the slice's limits, not
    port errors.
  - **Ported the same day, on your word:** the bazooka (`Bazooka`, `Rocket`, `RocketFollowingMouse`,
    `MiniMissileFollowingRocket`, `RocketSpCtrl`, `RocketSmokeEmitter`) and the blimp (`Blimp`, its builder,
    navigator, state machine and seven states, `Granade`, `BlimpSpCtrl`). Checked in the development build with
    sound off, the enemies killed from the page to get through the waves quickly: blimps spawn in wave 2 and go
    through travelling, deploying, attacking, retracting and the hatch states, and shoot; waves 2 and 3 finish;
    the bazooka fires (level 1, and level 3 with its two mini missiles), explodes on the ground and uses up
    its ammunition at level 3 (5 rockets, then 4). No errors besides the stubs. Not checked: the grenades
    (no blimp of level 1 or more came up), the bonus a blimp can carry, a blimp's debris.
  - **The slice now ends at wave 4** (difficulty 3), which brings CrazyGuns and a DroneBopper: the same
    softlock, until they are ported in Phase 6.
  - **Seen while checking, as in the original:** wave 2's blimps are level 0, so they drop no grenades
    (`Bombing` gets `2 × aggressiveness` = 0 bombs); a rocket that touches the cage wall is removed without
    exploding (`Rocket.onCollision`), and the level 3 and 4 rockets turn slowly enough to circle into it;
    `BlimpBuilder.getShieldFromBody` returns null, so a blimp has no shield fixture. A click shorter than one
    tick does not fire, because the game reads the button state on its tick (Flash does the same).
  - **The weapon bar read "∞ BAZOOKA"** where the reference shows "BAZOOKA ∞". Cause: in Flash,
    `autoSize = "center"` moves the field's `x` as it shrinks the field, and does it at once; the runtime moved
    the box inside the field instead, so `PowerBar` put the ∞ on the wrong side. Fixed in `TextField`, with
    unit tests (`tests/unit/flash/text.test.ts`); the bar now matches the reference.
- **Found on your second play (5 December):**
  - **The energy bar stayed full.** `HealthBar` sets the right frame (port and original match), but the bar's
    fill is masked by a morph shape, and PixiJS masks with a Container by stencil: every quad counts as its
    whole rectangle, and a rasterised shape's quad covers the shape's bounds at every ratio. Fixed in the
    runtime (`flash/display/flashMask.ts`): a mask whose view is one quad masks with that Sprite, by alpha, and a
    morph mask rebuilds its parent's mask group when its quad changes. PixiJS's render-to-texture alpha mask for
    a Container drew nothing here, so masks of several quads still mask by rectangles (trap 25). Checked: the
    bar shows 70 % green and 20 % red at those energies, and the weapon bar is unchanged.
  - **The pause button did nothing.** HUD's full-screen danger overlay (alpha 0, `mouseEnabled = false`) lies
    over the pause and sound buttons. The runtime's hit test ended at the first object hit and gave the click
    to the HUD. Flash keeps looking below an object that takes no mouse events, so the button gets it (it works
    in the projector). Fixed in `Stage`'s hit test; the unit test that assumed the other rule is changed
    (trap 26). Checked: the button pauses (overlay shown, the robot does not move) and a click continues.
  - **Waves:** with the enemies killed from the page, waves 0 to 3 run as `waves.json` says: the welcome, five
    InsaneSaws at 0, 2.1, 7.2, 7.4 and 12 s, then the bazooka with blimps and saws, the bazooka upgrade, the
    minigun upgrade with blimps. Wave 4 waits forever for a CrazyGun and a DroneBopper (the
    `WaveManager.addDroneBopper` error you saw is that stub), so nothing comes after it. In the reference the
    red robots arrive about 63 s into the game and a boss about 108 s in: those need Phase 6.
  - **Volume control** (you asked): a slider at the top right of the page, outside the game, kept in the
    browser's storage, starting at 50 % (DV5 in `docs/deviations.md`).
  - **Ported the same day, on your word:** the CrazyGun (`CrazyGun`, its builder and state machine, the
    states `Following`, `Turning`, `Cocking`, `Attacking`, `Cackling`, `Throwing`, `CrazyGunSpriteCtrl`) and
    the DroneBopper (`DroneBopperActor`, its builder and state machine, the states `CargoState`, `DropState`,
    `FlyState`, `DroneBopperSpCtrl`). The head fixture's `-0` is ported as `-0`
    (decompiler deviation 1). Checked the same way, enemies killed from the page after 10 s: waves 4 and 5
    bring DroneBoppers, which carry an InsaneSaw down, drop it and fly off, and a CrazyGun, which walks,
    cocks, shoots and cackles. Both draw whole (wheels, body and gun; propeller). No errors besides the stubs.
    Not checked: the CrazyGun's grenade throw (it came up only at random, 30 % when in range, and was not
    seen), its debris, a drone shot down with its cargo, and the look against the reference (no frame of the
    recording shows either one clearly).
  - **The slice now ended at wave 5** in that run: it requires a junk robot (`junkAgeOfSpeed`), then a stub,
    so the wave waited. What a wave brings varied between my two runs, so where it stops can vary.
  - **Ported the same day, on your word:** the junk robots (`JunkRobot`, `JunkBuilder`, `JunkType`;
    `RobotFactory.createJunk`, `WaveManager.addJunk`). The HUD's junk arrow was already ported, the junk art
    is in the start-up asset list, and the renderer gives junk its default sprite controller, as the original
    does. The shape table was checked against the original by script (96 points, 38 shapes, 6 types).
    Checked with sound off: each of the six junk types, dropped from the page, falls with the arrow shown,
    explodes on the ground and leaves its debris (20 pieces in all, as the types list); a full run with the
    enemies killed from the page finishes wave 5 and starts wave 6. No errors besides the stubs.
    Not checked: a junk robot hitting RoboMe (the test robot took no damage), shooting one down, and the look
    against the reference.
  - **The slice then ended at wave 6**, which requires the boss.
  - **Ported the same day, on your word:** the boss (`BossActor`, `BossBuilder`, `BossConfig`, `BossWeapons`,
    `BossSaw`, `BossShoulderSaw`, `BossBazooka`, `BossFlamethrower`, `BossStateMachine` and its 21 states,
    `BossSpCtrl` and the four weapon controllers in `bossweapon/`), and what it needs that was not ported yet:
    `FlamethrowerBullet` with `FlamethrowerBulletSpCtrl`, `Pulse`, `PointOscillator` and `Oscillation`. The boss
    tests in `GameWrapper` (the "big wreckage" award and the music after a boss) and `Statistics` (boss level and
    type) are back. The debris vertex table was transcribed by script from the original.
    - **Trap 20, a new case:** a field whose start value is a plain constant is set when the object is created,
      before any constructor. `BossState`'s `_navTargetID`, `_navElevation` and `_navSpeed` are such fields, and
      `BazookaRetractingState` sets two of them before `super(...)`; a TypeScript initialiser in `BossState` would
      undo them. They are prototype defaults instead (`docs/port-conventions.md`), with unit tests
      (`tests/unit/boss.test.ts`).
    - **Kept as in the original:** `getGunBulletPrototype` tests the rocket where it means the bullet (it cannot
      go wrong in the game: guns are made first, one builder per boss); `deployWeapon` makes a saw from the
      bazooka's fixture too; the flame state's `exit` skips `super.exit()`; `BazookaRetractingState` keeps
      the navigation it sets before `super(...)`, as in Flash.
    - **Checked with sound off:** a boss with each single weapon (saw, bazooka, guns, flame, dropping enemies),
      level 3, went through all its states for 40 s each: the saw boss deploys, charges and retracts its saw
      with the shoulder saws out, the bazooka fires rockets (36), the guns fire 134 bullets, the flamethrower 152
      flames, and the hatch opened once (the waves were adding robots at the same time, so its drop was not told
      apart). Killed, it breaks into 7 debris pieces and 4 explosions. It draws like the reference (about
      3 min 10 s into the recording): hull, side propellers, pipes and saw underneath, guns with muzzle flashes,
      smoke from half health. A full run with the enemies killed from the page went through waves 1 to 13,
      with the first boss in wave 6 and a second one later, and no errors besides the portal stubs.
    - **Not checked:** the boss hurting RoboMe (the test robot took no damage), the red flash when it is hit,
      the music change after a boss, and the bazooka, flame and poop poses side by side with the reference.
  - **The slice then ended where the flamethrower is picked up** (`Flamethrower.upgradeToLevel`, then a stub,
    came up by wave 13 in that run; ported since).
- **Found on your third play (5 December):** shooting down a DroneBopper raised an error 50 times
  (`Cannot read properties of undefined (reading 'createDebris')`). A port mistake from the DroneBopper port, not
  the boss: `DroneBopperBuilder` set its factory with `preSuper`, but `ActorBuilder` is a plain class whose family
  has no root that runs pre-super code, so the factory was never set. The original sets it before `super(...)` and
  `ActorBuilder`'s constructor calls nothing overridden, so it is now set after `super()`. All 50 other classes
  that use `preSuper` were checked: their root runs it (`AS3Object`, which `EventDispatcher` and `BitmapData`
  extend, or `FixtureDefinition`). A unit test now checks that for every class (`tests/unit/presuper.test.ts`).
  Checked with sound off: drones shot down without cargo, with an InsaneSaw and with a CrazyGun break into two
  debris pieces and an explosion, with no errors besides the portal stub `GameServices.giveAward`.
- **High scores, on your word (5 December), ahead of Phase 7:** `GameServices.showHighscores` and
  `saveHighscore` show a local box over the stage in place of the portal's (`docs/deviations.md` DV6): after a
  game, the height and an optional name; from the menu, the top ten with name, height and date. Scores stay in
  the browser's local storage. Unit tests for the table (`tests/unit/highscores.test.ts`). Checked with sound off
  in a separate tab: HIGH SCORES shows the empty table and Close goes back to the menu; a game over shows the
  save view with the height, a typed name and Enter save it, a score below the ten shows under them highlighted,
  keys typed in the box do not reach the game, no errors. The test scores were removed afterwards. Not checked:
  resizing the window while the box is open, and names outside the font's characters.
- **Found on your fourth play (5 December):** three stub reports, which the overlay counts as errors:
  `Flamethrower.upgradeToLevel` and `Flamethrower.perform` (the game now gets as far as the flamethrower) and
  `GameServices.giveAward` (drones shot down now count towards awards). No other errors.
  - **Ported:** `Flamethrower` in full (levels, ammunition, sounds, the two flames of each shot, "flamethrower on
    max" with its award), with the `FlamethrowerBullet` the boss port brought.
  - **`giveAward`** now does what the game's own offline stand-in does (`MiniclipServices`, which the projector
    reference ran): SUCCESS without data for an award id above 0, FAIL otherwise. `AwardsManager` ignores a
    SUCCESS without data, so no award voice plays, as in the reference; an award asked for twice in one game plays
    the "not given" sound, as before. Local awards with their voices stay a Phase 7 choice (question 3).
  - **Checked with sound off** in a separate tab: picked up and selected, the flamethrower fires a stream of
    flames from the gun and the HUD shows FLAMETHROWER; upgraded to level 4 it has 85 rounds, fires level-4
    flames (16 damage points) with the invisible ones (5), and uses ammunition (82 to 73 in 1.5 s); the award
    request answers SUCCESS without data, a second one in the game AWARD_NOT_GIVEN. No errors, no stubs. Not
    checked: the flames against the reference, damage to enemies, and the downgrade when a level's ammunition
    runs out.
- **The tazer, on your word (5 December):** `Tazer`, `TazerRay`, `TazerTargetFinder`, `TazerRaySpCtrl`,
  `TazerRayMasked`, `TazerRayTiling` and `DelayedTween`; the renderer's `TazerRay` branch and the wave manager's
  `TazerRay` test are back, as in the original.
  - **Trap 20:** `DelayedTween` sets its delay before `super(...)`, and `Tween`'s constructor calls the overridden
    `start()`: the delay is set in preSuper, and `delayedstart` is a method, not a bound field, because a field
    would not exist yet when `start()` runs. `TazerRaySpCtrl`'s fields are read by `update()` during
    `SpriteController`'s constructor: set in preSuper too. Unit tests for the delayed start
    (`tests/unit/tazer.test.ts`).
  - **Kept as in the original:** a ray keeps the gun level it was made with while it links the same two actors;
    switching to another weapon removes the rays without calling `stopShooting`.
  - **Checked with sound off** in a separate tab: aimed into the air, one faint ray of 8.3 m (250 px) with a
    lightning ball at the gun; aimed at four InsaneSaws, the rays link the gun to the nearest saw and that saw to
    the next two, until the reach runs out (the fourth, 7 m away, is not linked), and each linked saw takes 0.5
    damage points a step (26 in 52 steps). At level 4 the reach is 25 m and the fourth saw is linked; the saws
    die in 29 steps; the rays go back to one ray into the air, and releasing the button or switching weapons
    removes them; ammunition 500 a level, used while firing. No errors, no stubs. Not checked: the look against
    the reference, the ray's grow-in animation between enemies, and the sounds.
- **A test level, on your word (5 December):** `game/test-level.html` (`docs/test-level.md`), the game with a
  debug panel: start a game with waves off and god mode, pause, freeze and step frames, game speed, game over,
  the high-score boxes, next wave, destroy all enemies, remove debris, full energy, endless ammunition, weapon
  upgrades and selection, spawning each enemy (level, side, count, drone cargo, junk kind, boss weapons) and each
  pick-up, awards and their voices, every sound, on-screen messages, the original's physics view
  (`GameWrapper.initDebugDraw`, compiled in but switched off) and hiding the HUD, with live counts of the actors
  and the errors. The game's own code is unchanged; the game page and the test level now both start the game
  through `src/boot.ts`, and the player has a speed factor. A smoke test starts a game from the panel and spawns
  each enemy (`tests/smoke/test-level.spec.ts`).
  - **Checked with sound off** in a separate tab: every control above, each with the result it names. No errors
    came up, and the high scores were left as they were.
  - **Two limits found:** a Start game click before the menu shows is lost, so the button waits for the menu. A
    DroneBopper spawned without cargo fails when it drops it, so the panel always gives it one.
  - **Found on your first use (5 December):** the frame-rate line and the volume control covered the stage (now
    in a bar above the panel); the title music went on in the game, because with waves off wave 1's sound item,
    which starts the game music, never plays (the panel now asks for it); and RoboMe could not move after god
    mode was ticked, because the focused checkbox kept the arrow keys (checkboxes and lists now give the keys
    back). Checked with sound off: the stage is clear, GameTheme01 is the only music playing after Start game,
    and RoboMe moves both ways with god mode on, off and on again.
  - **A nicer panel, on your word (5 December):** a dark theme with cards for the sections, a status light in a
    sticky header, labelled rows, switches for the checkboxes, a highlighted speed, red buttons for the
    destructive actions, an energy bar, level pips per weapon with the one in hand marked, and the awards in
    columns. Only the page's look changed; every control does what it did. Checked with sound off, narrow and
    wide: the layout, the pips, the bar and the held weapon after upgrades, and the drone, junk and boss options
    showing only for their kind.
  - **Found on your second use (5 December):**
    - A boss spawned at a side stayed out of view. The game's waves drop it in the middle (x 0.5); at a wall it
      lands outside the cage and walks away. The panel now drops it in the middle, or a little inside the walls.
    - The subtitle field showed nothing: the HUD has one line, which shows the title (the subtitle only without a
      title), as in the original. The field is gone, with a note.
    - Weapon and Upgrade pick-ups: explained in the docs (level 1, or one level up).
  - **On your word (5 December):**
    - The test level takes input only while the stage has the focus. The click that gives it the focus does not
      fire, and held keys are let go when it goes. This is an input-layer option that only the test level sets.
    - An infinite jetpack switch, which uses the jetpack's own top-up.
    - A smoke test checks both: Up does nothing before a click on the stage and burns fuel after it, and the fuel
      stays at 100 % with the switch on. Boss positions were checked with sound off in a separate tab: from the
      middle, left and right it stays inside the cage.
  - **Stuck under junk, found on your third use (5 December):** reproduced with sound off by breaking 24 junk
    robots over RoboMe. The terrain does not merge debris over him (protectActor), so loose pieces pinned him,
    and pieces merged on both sides walled him into a pit 6 m deep: he could not walk, and a jump wedged him.
    The game is unchanged. A **keep RoboMe free** switch (on at first) and a **Free RoboMe** button remove debris
    lying on him for 2 s and fill a pit he cannot leave up to its lower rim. With the switch on, he walked 4 m
    each way through the same pile-up, and again after a second one. With it off he was stuck, and the button
    freed him. A unit test checks the pit rule.
  - **Spawn level, on your word (5 December):** the level box went from 0 to 10. The game uses 0 to 5 (reload
    times reach nothing at 7 or 8). This entry first said 1 to 5, taking a 0 digit in `waves.json` to mean "left
    out". On 6 December, on your question, that turned out wrong: the original reads each kind's level one digit to
    the left of its on/off bit, so its first waves send InsaneSaws and blimps at level 0 (a level-0 blimp drops no
    bombs). Level 0 was added to the list then, for every robot but the boss. The boss reads its level divided by 10, so
    every panel boss had strength 1. The box is now a list from 1 to 5: a strength for the boss (sent times 10),
    the cargo's level for a drone, and hidden for junk. Checked with sound off: each kind got the aggressiveness
    chosen, and a drone's InsaneSaw landed at the cargo level.
  - **Menu, settings and cheats, on your word (5 December):** `docs/deviations.md` DV7 and DV8.
    - The menu's DOWNLOAD WALLPAPERS and PLAY MORE GAMES are hidden. DEBUG LEVEL (NORMAL GAME on the test level)
      and SETTINGS take their places.
    - The settings box has "Hide MINICLIP logo in game" and "Cheat mode".
    - In cheat mode, a CHEATS button in the game opens a small menu: god mode, endless ammo and infinite jetpack,
      plus fill health and max weapons (added on your word the same day, when you also asked for smaller, cleaner
      boxes).
    - A "CHEATS ON · NO SCORES" badge shows on the menu and in the game.
    - Games started in cheat mode, and all games on the test level, save no high score and no record height. The
      table shows why.
    - **Code:** in `game/src/extras/`. The test level's helpers moved there from `game/src/testlevel/game.ts`.
    - **Checked with sound off in a tab of my own:** the buttons, the box and the hidden logo; the cheat menu
      pausing and resuming; god mode stopping a hit; max weapons (all at level 4) and fill health. Game over in
      cheat mode showed the table with the notice and changed nothing in storage.
    - **Smoke tests:** three new ones. They check the links both ways, cheat mode kept after a reload, the CHEATS
      menu in a game, and no score from the test level.
    - **Found on your use (5 December):** the Max weapons button ran past the menu's right edge, and resuming
      from the PAUSED screen left the menu open. The buttons now shrink to fit, and the menu closes when the game
      resumes. The smoke test checks both: no label outside its button or the menu, and a click on the PAUSED
      screen closes it.
  - **Frame rate and volume, a new look (5 December):** both are rounded, translucent chips at the top corners
    (`game/src/runtime/chips.ts`). The frame rate has a dot (green at full speed, amber when frames drop, red at
    half speed or less) and bold values, and errors turn red. The volume has a speaker icon that follows the level
    and an amber slider. On the test level they sit plainly in the side bar. Checked on both pages. The tick count
    was then dropped from the chip on your word; errors keep their tick stamps, and the test level's header still
    shows it.
  - **Enemy health and level, on your word (5 December):** a View switch on the test level draws a health bar over
    each enemy. It shows the enemy's level (the boss's strength) and its health out of its kind's starting health.
    Checked with sound off: the boss, blimp, saw and CrazyGun each showed the level spawned, and damage showed in
    the bar's length and colour. The boss's label stays on the stage below the HUD. The test-level smoke test turns
    it on and expects labels.
  - **No right-click menu, on your word (5 December):** `docs/deviations.md` DV9. The boot smoke test checks that
    the stage cancels the menu.
  - **Not checked:** Freeze and Speed with the page in front (the test tab was in the background and was ticked
    by hand), and the panel in browsers other than Chromium.
- **Not verified yet:** feel against the reference (speed, jump height, fire rate, camera), which is the gate;
  sound played aloud; any browser but Chromium.
- **Gate passed 6 December 2026, on your word:** "I played and overall the feel matches a lot the original".

### Phase 6: port the rest

In batches by subsystem, taken from the port map: bonuses, particles and effects, wave system, awards, statistics.

For every class: port, check against its trap census, run `npm run check`, run the structural parity lint, do the
second-pass review against the AS3, update the port map, commit.

**Gate per batch:** every class at "reviewed", a play-through of the feature, no unexplained lint findings.

**Started 5 December 2026, on your word ("Commit and start phase 6"), with Phase 5's gate still open** (your
comparison of feel against the reference). The work committed before it is `fbd1ce8`.

- **Where it starts:** the code is already ported. Of the 309 classes to port, 307 have their TypeScript file.
  The other two (`HUD_font0` and its base class `FontAsset`) are an embedded font that the asset library makes
  when the SWF loads, so they count as replaced. So this phase is the second pass: every class read beside the
  original with its trap census (section 8, rule 6), and each feature played.
- **Progress record:** `tools/port_status.py` writes the `status` column of `docs/port-map.csv`:
  - `ported`, `todo`, `replaced` or `dropped`, worked out from the files;
  - `reviewed` or `verified` from `docs/port-reviews.csv`, which keeps the reviews apart from the map, since
    re-running the census would reset the map.
  - It also corrects the census's targets for the `fl` classes (`game/src/fl/fl/` to `game/src/fl/`).
  - `--check` fails when the map is out of date.
- **Structural parity lint** (section 8, rule 7): `tools/parity_lint.py` writes
  `reports/parity/parity-lint.md` and `.json`. Per class, it lists the numbers, strings and member names of the
  decompiled original that the TypeScript lacks, and the other way round. It skips the original's `package` and
  `import` lines, and 0 and 1.
  - **First run:** 307 classes compared, 27 with something missing. Every one is explained:
    - left out on purpose: the page scripts (DV4), and the stubs `YoMeLoader` and debug draw;
    - the clock (DV2): `getTime` became the game clock;
    - renames for traps 21 and 23: `_radius`, `_velocity`, `_elapsed`;
    - object keys the original writes in quotes;
    - the SWF header's values in `Main`;
    - unused locals: `HUD.redraw`, `WaveCreator`'s `_loc10_ = 20`;
    - a static list built with a literal (`SmokeEmitter`);
    - `substr` written as `slice` (`Statistics`);
    - an empty `if` (`SpriteController`).
  - So no real mistake was found at class level. The lint compares sets per class, not per method, so a value
    in the wrong method does not show.
- **Batches:** the five subsystems named above first, then the rest by package:
  1. bonuses: 5 classes;
  2. particles and effects: 19 classes in `particles`, and the effects of `rendering`;
  3. the wave system: `gameutils.waves`, `WaveManager`, `WaveCreator`, `WaveFlags`;
  4. awards: `AwardsManager`;
  5. statistics: `Statistics`;
  6. and on: actors by kind, the gadgets, sound, rendering, the HUD, the screens and menus, the box2dgame and
     terraingame bases, the library code.
     - The 93 actor classes are split by kind (6 December): 6 the robot bases, `fsm`, InsaneSaw and CrazyGun;
       7 the blimps and the drone bopper; 8 the bosses; 9 RoboMe, the junk, debris, cage and explosion.
     - Then 10 the weapons, 11 the sound, 12 the rendering, 13 the HUD, 14 the screens and menus, 15 the game's core, 16 the box2dgame bases, 17 the controls, 18 the terrain and utils, 19 the library code.
- **Batch 1, bonuses: done 5 December.** `BonusCommand`, `HealthBonusCommand`, `WeaponEnablerBonusCommand`,
  `WeaponUpgradeBonusCommand` and `BonusActor` are reviewed; all match line by line.
  - The two field assignments the original makes before `super()` are in the right place. `BonusActor`'s are in
    `preSuper` (trap 20). In `HealthBonusCommand` the order cannot be seen.
  - The `int` and `uint` parameters are coerced (trap 1). `BonusActor`'s own `_radius` has a name of its own
    (trap 23).
  - Played with sound off on the test level, with no errors:
    - a health pack took energy from 1500 to 5000, with "ENERGY RESTORED";
    - the weapon pick-up gave the flamethrower at level 1 and selected it, with no message, as in the
      original;
    - the upgrade raised it to level 2, with "Flamethrower upgrade";
    - a weapon pick-up for a weapon already owned changed nothing.
- **Batch 2, particles and effects: done 5 December.** 22 classes reviewed: the 19 in `particles`,
  `EffectsManager`, `Shaker` and `ExplosionSpCtrl`. (`Explosion`, `ExplosionRayCast` and `ExplosionResult` are blast
  physics and go with the weapons.)
  - **Bug found and fixed (trap 1):** `ParticleModel.startLife` and `life` are `int` fields in the original, so a
    random life is cut to a whole number. Three emitters gave a fractional life: `ExplosionEmitter`
    (`40 + random * 10`), `RicochetEmitter` and `ShellEjectEmitter`. `ParticleController` removes a particle when
    `--life` reaches exactly 0, which a fraction never does, so every shrapnel piece, ricochet spark and shell
    casing stayed on the display list, updating every frame, for the rest of the game.
    - Seen in the game: 18 particles left 10 s after six robots were destroyed. After the fix the count peaks at
      18 and is 0 after 10 s.
    - `tests/unit/particles.test.ts` checks that the lives are whole numbers and that a particle leaves the stage.
  - **The rest match line by line**, including `SmokeEmitter.setStrength` computing the interval from the old
    strength, `TestBitmap` drawing into its parameter, and `Spark`'s `int` colour steps.
  - **A consequence of DV2, noted there:** `EffectsManager` turns effects off when the measured frame rate is under
    40. On the game clock it always reads 60, so the port never does; a slow machine in the original would.
  - **Scan of the whole port for the same trap:** `int` or `uint` fields assigned `Math.random`, a division or a
    decimal without `int()`. Seven hits, none real: other fields with the same name (`Tween.delay` and `time` are
    `Number`s, the gadgets' `position` is a `Point`, and `_playheadDir` is ±1). It matches by name, so the later
    batches still read every assignment.
  - **Played** with sound off on the test level, with no errors: explosions, a minigun burst (up to 4 casings and
    ricochets, none left after 4 s) and the bazooka.
- **Batch 3, the wave system: done 5 December.** 10 classes reviewed: `WaveItem`, `WaveTypes`, `Wave`,
  `WavePlayerEvent`, `WavePlayer`, `WaveLoader`, `LevelLoader`, `WaveFlags`, `WaveCreator` and `WaveManager`.
  - **No real bug.** Two coercions were added so the classes match their originals on their own; neither changes
    play, since the callers pass whole numbers:
    - `WaveFlags` stores its `uint` parameters through `uint()`;
    - `WaveCreator.createBossWave` coerces its `int` and `uint` parameters before working out the weapon budget.
  - **Kept as in the original:** the unused random draw in `createJunkWave`, and `addJunk` reading the lowest
    elevation for its side effect.
  - **A difference that cannot show in play:** `WaveManager`'s required lists start empty, where the original's
    are null until the first wave. An actor removed before then would throw in the original, but the waves start
    with the game.
  - **Played** with sound off on the test level, with waves on and the enemies destroyed after every second:
    - 23 waves in 7 minutes of game time, with no errors;
    - every wave spawned what `waves.json` says, at the levels in its digit strings;
    - the tips, the three bosses (saw at difficulty 5, bazooka at 9, flamethrower at 14) and the "AWESOME!"
      waves came in order;
    - from wave 21 on, the generated waves had every enemy at level 5 and three weapon upgrades each.
- **Batch 4, awards: done 6 December.** `AwardsManager` is reviewed.
  - **No real bug.** Its award ids are now coerced to `uint` (trap 1): in `giveAward`, both sound lookups, and
    what goes into the list of awards already given (a `Vector.<uint>`). No change in play, since the callers
    pass the constants.
  - **The path around it matches too:** `World.giveAward` (already coerced), `GameWrapper`'s three award handlers
    and its triggers (big wreckage on a boss, triple and huge kill for 3 and 4 deaths under 1.5 s apart, and
    the three heights), and `ScrapAttackAudio.play`, which ignores the empty id an award with no voice gives.
  - **With the local service** (the game's offline stand-in: SUCCESS without data), the first request for an
    award in a game plays nothing; a repeat plays the weapon's "on max" voice for the four weapon awards, and
    nothing for the others. `tests/unit/awards.test.ts` covers this, the coercion, an answer with an id (the
    "new award" voice path), FAIL and ERROR, and `destroy`.
  - **Played** with sound off on the test level, no errors:
    - all weapons to level 4 asked for the four weapon awards;
    - in a new game, four saws destroyed together asked for triple and huge kill, and a boss for big wreckage,
      each silent;
    - four more saws asked again and got the "not given" answer;
    - every award from the panel, twice each, played as above.
- **Batch 5, statistics: done 6 December.** `Statistics` is reviewed and matches line by line. Nothing changed in
  the code.
  - What it reports at game over goes only to the portal's tracking (`Main.trackData`), which the port drops, so
    none of it shows in play. The game screen's calls match: start with the game; finish, "GameOver" and
    "GameData" at its end.
  - **Kept as in the original:** `finish()` removes the timer's listener without stopping the timer; the
    session's start and end times go through `int` (they wrap, and only their difference is used); a boss with a
    "Poop" or "Normal" pose is type 5.
  - **A consequence of DV2, noted there:** the session length and the seconds with each weapon follow the game
    clock. Seen while testing: with the browser pane in the background, frames were throttled to 6 a second and the
    game ran at 45 ticks a second, so a session counted fewer seconds than the wall clock.
  - `tests/unit/statistics.test.ts` checks the report: the `int` cuts towards zero, the terrain string, the
    enemy count, the boss type from each pose, and weapon seconds counted only while all four weapons are held and
    only until `finish()`.
  - **Played** on the test level with sound off, no errors: bazooka for 204 ticks, then tazer to game over. The
    report had 3 and 11 weapon seconds, matching its 14 s session, every weapon at level 4, and the terrain heights.
    - Each game over adds one to the stored play count (`sessionCount`). My two test games took it from 7 to 9;
      I put it back to 7. The height record and the high-score table were not touched.
- **Batch 6, the robot bases and the ground enemies: done 6 December.** 31 classes reviewed:
  - the bases: `ActorIDs`, `ActorBuilder`, `Robot`, `EnemyRobot`, `BaseRobot`, `LandRobot`;
  - the state bases in `fsm`: `RobotState`, `EnemyRobotState`, `EnemyStateMachine`;
  - InsaneSaw: the class, its builder, config, state machine, `SpinSaw` and its six states;
  - CrazyGun: the class, its builder, config, state machine and its seven states.
  - **No real bug.** Three `int` coercions were added so the classes match their originals on their own (trap 1);
    none changes play, since the callers pass whole numbers:
    - `SawConfig` coerces its level before adding it to the two thresholds;
    - `InsaneSawBuilder.positionSawBlade` coerces its side;
    - `InsaneSaw.turn` coerces its orientation.
  - **Checked and right:** the fields set before `super()` (trap 20) in `BaseRobot`, `LandRobot`, `InsaneSaw`,
    `CrazyGun`, `SpinSaw` and the state bases. `CrazyGun`'s plain field initialisers run after `super()`, but nothing
    during construction reads them.
  - **Kept as in the original:** `InsaneSaw.alignToTerrain` clamps at -0.755 but sets -0.75; CrazyGun's unused
    `_inclinationInertia`, `getTerrainNormal`, `Cocking._orientation` and `Following.calculate`; the CrazyGun's
    bullets use the blimp's bullet symbol.
  - `tests/unit/actors.test.ts` checks both configs: the whole level and the random spread.
  - **Played** on the test level with sound off, god mode on and waves off, no errors:
    - two saws at level 1 and two at level 4 for 1500 ticks went through following, turning, excited and
      charging;
    - CrazyGuns at levels 1 and 4 went through walking, turning, cocking, attacking, cackling and throwing, with
      22 bullets and 2 grenades;
    - hit while following, a level-4 saw switched to defending and a level-1 saw kept following; both then went
      excited and, 48 ticks later, charging;
    - destroyed, each saw left two wheels, its body, its blade and a size-1 explosion; the CrazyGun left four
      wheels, its base and head, and a size-2 explosion;
    - saved data unchanged; no game over, so the play count did not move.
- **Batch 7, the blimps and the drone bopper: done 6 December.** 20 classes reviewed: `Blimp`, its builder, config,
  navigator, state machine, the state base and six states; `DroneBopperActor`, its builder, state machine, the state
  base and three states.
  - **No difference found;** nothing changed in the code.
  - **Kept as in the original:**
    - `BlimpBuilder.getShieldFromBody` returns the loop variable after the loop, which is null by then. So a blimp
      has no shield fixture: its Shield actions do nothing, and every collision counts as a hit on its body.
    - `getDebris` reuses one fixture definition for both blimp halves, and passes the drone's growing fixture list
      to both of its pieces.
    - `Bombing.resolveAttackSingle` is never called. A level-0 blimp has no bombs (`2 * aggressiveness`), so it
      opens and closes its hatch without bombing.
    - The drone's state machine ticks with the step's time (`update(param1)`), the blimp's with the default 1.
  - **Checked and right:** the fields set before `super()` (trap 20) in `Blimp` and `DroneBopperActor`; the
    `int` cuts in `BlimpNavigator` (`_cnt` from a Number frequency) and `Bombing` (`_ammo`); `findTargetLocation`
    relying on Flash's `Rectangle` edge setters, which the runtime has.
  - `tests/unit/blimps.test.ts` covers the navigator's push and its cadence (every frequency + 1 updates, frequency
    cut to an int), the target box with its bounds in either order, and the missing shield.
  - **Played** on the test level with sound off, god mode on and waves off, for 2400 ticks, no errors:
    - blimps at levels 0, 1 and 3 travelled, deployed the gun, attacked and retracted. The level-1 blimp bombed;
      the level-0 one opened and closed its hatch with no bombs;
    - drones carrying a level-1 InsaneSaw and a level-2 CrazyGun went through cargo, drop and fly, dropped their
      cargo, and left the world;
    - 39 bullets and 7 grenades in all;
    - destroyed, a drone left its body, its propeller and a size-1 explosion, and its cargo saw was released and
      destroyed at once. A blimp left its two halves and a size-2 explosion;
    - saved data unchanged.
  - **Test fix found on the way:** two smoke tests read a switch right after clicking it, but the game handles a
    click at its next tick. Under four workers they sometimes read it too early. They now wait for the state
    (`expectUiState`).
- **Batch 8, the bosses: done 6 December.** 31 classes reviewed:
  - `BossActor`, its builder, config, weapon bits and state machine;
  - `BossBazooka`, `BossFlamethrower`, `BossSaw`, `BossShoulderSaw`;
  - the state base `BossState` and its 21 states.
  - **No real bug.** Four `int` coercions were added (trap 1), none changing play since the callers pass constants:
    `BossActor.deployWeapon` and `retractWeapon`, `BossBuilder.getGun` and `addWeapon`.
  - **Kept as in the original:**
    - `getGunBulletPrototype` tests `_rocketPrototype` where it means `_bulletPrototype`. A rocket made before any
      bullet would make it read a null bullet and throw. It never happens: the states build their weapons in their
      constructors, and the gun state is built before the bazooka state.
    - NAV_LEFT and NAV_RIGHT work out the higher of two heights and then use the first (the target's alone).
    - The enemy drop counts the boss itself, so a strength-1 boss never drops enemies.
    - `createBodies` stores the left shoulder saw as `_shSawRight` and the right one as `_shSawLeft`.
    - `deployWeapon` makes a `BossSaw` from any weapon's fixture, the bazooka's too.
  - **Checked and right:**
    - the fields set before `super()` (trap 20): `_character` in five states;
    - BossState's start values kept on the prototype, so `BazookaRetractingState`'s values set before `super()`
      survive;
    - the tables read by strength: `createBoss` clamps it to 1–5, so they always have a value and the
      default-parameter trap (an `undefined` argument taking TypeScript's default instead of becoming NaN) cannot
      happen;
    - `Point.normalize` on a zero-length offset leaves it at zero.
  - A port comment in `GunAttackState` said a strength above 5 gave the guns an undefined reload time; it cannot
    happen (see above), and the comment now says so.
  - `tests/unit/boss.test.ts` now also covers where each navigation mode sends the boss: hover, centre, left and
    right (with the original's quirk), charge, moderate charge, above the target.
  - **Played** on the test level with sound off, god mode on and waves off, no errors:
    - the first boss (saw, strength 1): normal, saw deploying, idle and attack, retracting;
    - the second (bazooka): 16 rockets;
    - the third (flamethrower): 114 flame bullets;
    - a boss with all five weapons at strength 3, for 4200 ticks: every state of every weapon. It fired 3 rockets,
      88 flame bullets and 68 boss bullets, and dropped a CrazyGun and an InsaneSaw. Then it stopped dropping:
      with itself counted, three enemies is over its limit;
    - each boss left the builder's seven pieces and four size-2 explosions;
    - the page ran at 1 frame a second in the background, so the last boss was stepped tick by tick with the
      panel's Freeze and Step;
    - saved data unchanged.
- **Batch 9, RoboMe, the junk, debris, cage and explosion: done 6 December.** 14 classes reviewed: `RoboMe`, its
  builder, state machine and four states, `RoboMeDefeated`, `Debris`, `CageActor`, `Explosion`, `JunkRobot`,
  `JunkBuilder` and `JunkType`. With batches 6 to 8, every actor class is now reviewed.
  - **No real bug.** RoboMe's five weapon-index methods (`debugUpgradeWeapon`, `enableWeapon`, `upgradeWeapon`,
    `changeWeapon`, `selectWeapon`) now coerce their `int` parameters (trap 1); no change in play, since the callers
    pass whole numbers.
  - **Checked and right:**
    - all 96 vertices and 26 shape names of the six junk types, compared one by one;
    - the fields set before `super()` (trap 20) in `RoboMe`, `Debris`, `CageActor`, `Explosion`, `JunkRobot` and
      `RoboMeDefeated`;
    - the explosion's size-to-symbol rounding, and who it may damage (not its owner, not an enemy's fellow enemies,
      not projectiles, each actor once).
  - **Kept as in the original:** the trunk gets its three fixtures twice (`createTrunk` adds them and
    `RoboMeBuilder.getTrunk` again); `Standing`'s pose is "running"; RoboMe's `_done` is set and never read.
  - `tests/unit/robome.test.ts` covers the state machine:
    - the landing thud plays on the first landing only;
    - the footsteps start and stop with running;
    - RoboMe jumps after more than 8 updates off the ground, and lands 3 updates into a jump;
    - ducking enters once, 1.6 down, and standing goes 0.4 back up.
  - **Played** on the test level with sound off, the game stepped tick by tick (Freeze and Step), no errors:
    - RoboMe fell from the dropship jumping and landed running at tick 76, with the thud once and then the
      footsteps;
    - with the arrow keys set in `InputManager`: right and left about 5 units in 60 ticks, up jumped, down ducked,
      and releasing stood back up;
    - with god mode off, energy 5000 → 2000 → 800 gave "ENERGY LOW" and its voice only when it crossed 1000;
    - each of the six junk types exploded on landing into exactly its listed pieces with a size-2 explosion, and the
      pieces merged into the terrain within 200 ticks (the highest point rose from 15.6 to 14.2);
    - game over: RoboMe left its defeated body, the game-over sequence ran (it posts the total score every second,
      as the original's timer does), and the box showed "NO SCORE SAVED: TEST LEVEL";
    - the play count the game over added was put back to 7; the record and high scores were not touched.
- **Batch 10, the weapons: done 6 December.** 22 classes reviewed:
  - the bases `Gadget`, `Weapon`, `BaseWeapon` and `Projectile`, plus `BulletInfo` and `Materials`;
  - `Gun`, `UpgradeableGun`, `MachineGun`, `Bazooka`, `Flamethrower`, `Tazer`;
  - the tazer's `TazerRay` and `TazerTargetFinder`;
  - the projectiles `Bullet`, `FlamethrowerBullet`, `Granade`, `Rocket`, `RocketFollowingMouse`,
    `MiniMissileFollowingRocket`;
  - `BazookaAimCursor` and `JetPack`.
  - **No real bug.** Coercions added (trap 1), none changing play: `upgradeToLevel`'s `int` level in
    `UpgradeableGun` and the four guns (stored as a `uint`), and `FlamethrowerBullet`'s `uint` level.
  - **Checked and right:** the field order around `super()` in the weapon family (trap 20): `BaseWeapon`'s
    initialisers run after its subclasses' code before `super()`, as in ActionScript; `gotoAndPlay(0)` (the
    bazooka's nozzle) clamps to the first frame, as Flash does.
  - **Kept as in the original:**
    - `Rocket._exploded` is never set to true;
    - the bazooka's rocket handlers act on the newest rocket, not the one that sent the event;
    - the flamethrower's two flames share the first one's position (the cache);
    - the sound constants: all four flamethrower levels play the clip "Flamethrower04", and tazer level n buzzes
      with clip n-1 ("TazerBuzzing04" at level 1). The original's constants name them so.
  - `tests/unit/weapons.test.ts`: an automatic weapon held down fires every `reloadTime + 1` steps, a
    non-automatic one once per press; `upgradeToLevel` caps at 4 and never goes down; an empty level drops to the
    highest lower level with ammunition, levels 0 and 1 being endless.
  - **Played** on the test level with sound off, the game stepped tick by tick, firing through the game's own
    input (the mouse button in `InputManager`, the pointer on the stage), 150 ticks per weapon and level, no errors:
    - minigun levels 1 to 4: 19, 22, 25 and 30 shots (reload 7, 6, 5, 4), each with its invisible companion;
      ammunition 100, 120, 120 used shot by shot;
    - bazooka: 2 rockets per 150 ticks (reload 75), two mini-missiles each from level 3;
    - flamethrower: 15 double flames (reload 9), 85 fuel per level;
    - tazer: one ray into the air without enemies; at level 4 against three saws, three chained rays that
      destroyed all three;
    - "MINIGUN ON MAX!", "BAZOOKA ON MAX!", "FLAMETHROWER ON MAX!" and "TASER ON MAX!" at level 4, each asking
      for its award (none kept: the test level earns none);
    - saved data unchanged.
- **Batch 11, the sound: done 6 December.** 11 classes reviewed: `ScrapAttackAudio`, `SoundManager`, `SoundPool`
  and its three kinds (`LimitedPool`, `RandomPool`, `CrossFadingPool`), `SoundLoader`, `SoundEntity`,
  `SoundPlaying`, `SoundProperties` and `PlayDelay`.
  - **All match.** `ScrapAttackAudio` was compared by script: its 89 constants, and its 17 pools and 83 sound loads
    in order, with their volumes, loop flags and start positions, are the same. Its `play` now coerces its two `int`
    parameters (trap 1; no change in play).
  - **Kept as in the original:**
    - the sound constants that name other clips (all four flamethrower levels "Flamethrower04", tazer level n with
      clip n-1), so 83 loads give 80 sounds;
    - `RandomPool` reuses its name parameter as the loop variable;
    - a volume change while paused is lost: the pools go back to the volume they had (the game's sound button
      pressed during a pause, for one; the page's volume slider is apart and not affected);
    - `LimitedPool` and `RandomPool` measure their interval with `new Date()`, the game clock here (DV2), but every
      pool is made with an interval of 0, so it never counts.
  - **An original bug found, fixed on your word as DV12: music channels that never stop.** `CrossFadingPool` fades
    the old theme out and drops it from its list, but never stops its channel, so the theme goes on looping at volume 0. Flash, and
    the port, play at most 32 channels, and `Sound.play` gives nothing past that. Measured in the game: six theme
    changes took the channels playing from 3 to 9 while the music pool listed one theme. A game changes theme about
    four times plus two per boss, so after some five to seven games in one visit every sound and the music would
    stop. **Fixed (DV12):** a theme whose fade-out reaches silence has its channel stopped; a fade cut short by the
    next change fades on and stops when the new fade ends. Nine theme changes now keep the channels at 2. A second
    quirk is kept: two changes within one fade can leave a theme playing beside the new one (the loop in `play`
    skips it), audible and faded out at the next change.
  - `tests/unit/sound.test.ts` covers the pools with stand-in sounds: a plain pool's volumes and loops, replacing
    and leave-old pools, the random pool, the cross-fade (a theme once; the next starts silent; the old channel stopped
    once silent, and a fade cut short left to fade on), and pausing through the manager.
  - **Played** on the test level with sound off, no errors: 17 pools and 80 sounds loaded; the music went from the
    title theme to GameTheme01; the minigun-ready, landing and footstep sounds were asked for; saved data unchanged.
- **Batch 12, the rendering: done 6 December.** 37 classes reviewed: the renderer and camera bases
  (`box2dgame.rendering`: `Renderer`, `RendererCamera`, `SpriteController`, `ActorSpriteCtrl`,
  `CharacterSpriteCtrl`, `ScrollingBackground`, `ParallaxPanelController`), `PolygonRenderer` and `Rasterizer`,
  `ScrapAttackRenderer` and `NullRenderer`, `TerrainRenderer` and `DelayedTween`, the 20 sprite controllers of
  `scrapattack.rendering.spritecontrollers` and the four boss weapon views.
  - **All match.** The trap 20 work done in the first pass holds: every controller whose base constructor calls its
    overridden `setDisplayObject`, `addToRenderer` or `actor` setter sets its fields in pre-super code, in the
    original's order. Coercions so the classes match the original on their own (trap 1), with no change in play:
    the uint gun level of `TazerRayTiling` and `TazerRayMasked`, and `TerrainRenderer.drawSegment`'s int index.
  - **Kept as in the original:**
    - `ScrollingBackground` holds the background at `-right` at its far edge, not at its right edge less the view;
    - `CrazyGunSpriteCtrl` shows the fire nozzle whether or not the gun is shooting;
    - `DelayedTween` in frames mode takes its delay in milliseconds;
    - unused code: `drawWindow`, `NullRenderer` and `ParallaxPanelController` (never made by the game), and fields
      set and never read.
  - `tests/unit/rendering.test.ts` covers the camera (it moves just enough to bring the window into view, zooms out
    and never back in, and takes a step under 1 pixel at once with inertia), the hit tint (duration + 1 updates,
    then a plain colour transform) and the background scroll (1/depth, its bounds, a locked direction).
  - **Played** on the test level with sound off, no errors: every enemy kind; the drone carrying each robot; every
    weapon at level 4 (rockets with smoke, the aim cursor, flames, a tazer ray); 24 debris pieces rasterised into
    the terrain (its layer grew from 600 x 100 to 618 x 276); the bosses with every pose, the flame, gun and bazooka
    views (the launcher turning), the shoulder saws, and 3 smoke trails at 30 % health; the defeated hero's 200
    frames, stopping on the last, with 4 smoke trails. Saved data unchanged.
- **Batch 13, the HUD: done 6 December.** 6 classes reviewed: `HUD`, `HealthBar`, `PowerBar`, `Button`,
  `ButtonEvent` and `Component`. (`HUD_font0` is the embedded font, replaced by the asset library.)
  - **All match.** One coercion so the class matches the original on its own (trap 1), with no change in play:
    `HealthBar.setPercentage`'s two int parameters, as `PowerBar` already had.
  - **Kept as in the original:**
    - at full energy the bar is sent to frame 0, which Flash shows as the first, so it is sent there again (and its
      labels set again) every frame;
    - a weapon level with no ammunition of none (0 / 0) shows its strip as used up;
    - the height label beside the hero has no thousands commas, unlike the score at the top.
  - `tests/unit/hud.test.ts` covers the energy bar (energy lost as a frame, an unchanged frame left alone) and the
    weapon bar (the name with the endless-ammunition sign at level 1, name and level above it, the level strips, and
    the ammunition used at each level), with stand-in clips, and `createTextFormat`.
  - **Played** on the test level with sound off, no errors: each weapon's bar with its level and colour, and the
    flamethrower's bar emptying as it fires (79 of 85 left: frame 7); the energy bar, the red overlay on a hit of
    more than 100 fading by a fifth a frame, and not on a smaller one; the height score with its commas and smaller
    "ft", shrinking from size 60 to 38 to stay within 210 pixels at 1,234,567; the height label rising and fading
    in; the pause overlay and button; the wave title for 5 s (300 frames); the junk arrow playing once. Saved data
    unchanged.
- **Batch 14, the screens and menus: done 6 December.** 20 classes reviewed: the menu framework
  (`gameutils.gamemenus`: `ScreenContainer`, `BaseScreen`, `GameScreen`, `MainMenu`, `Highscores`, `GameOver`,
  `CutScene`, `GameInfo` and the two interfaces), its five placeholder graphics, and the game's screens
  (`ScrapAttackMainMenu`, `ScrapAttackGameScreen`, `ScrapAttackGameOver`, `AssetsProgressBar`, `TopLayerClass`).
  - **All match.** The trap 20 work holds (`BaseScreen`'s constructor calls the overridden `initGFX` and `init`).
    Coercions so the classes match the original on their own (trap 1), with no change in play: the int parameters
    of `ScreenContainer.startLevel`, `saveHighscore` and `showHighscores`, and of `Highscores.saveScore` and
    `showHighscores`. Two comments that said the menu's portal links open miniclip.com now say what the port does:
    `navigateToURL` opens nothing, and the two portal buttons are DEBUG LEVEL and SETTINGS (DV7).
  - **Kept as in the original:** `ScreenContainer` removes its game-manager listener under the wrong event name, and
    `BaseScreen` removes its stage listener from itself, not from the container; `GameScreen`, `CutScene`, the generic
    `MainMenu` buttons and the placeholder graphics are never used by the game.
  - `tests/unit/screens.test.ts` covers switching screens (the old one hidden and taken off, an unknown id thrown),
    the top layer kept on top, starting a level, the game screen's cut-scene flow, and the generic menu's buttons.
  - **Played** on the game page with sound off, no errors: credits and back; the version label (v1.0.9); PLAY's
    83-frame launch, then the game screen, the game made 6 frames (100 ms) later and the progress bar taken off; a
    game over to the Highscores screen and its box, and the box closed back to the main menu. Saved data restored
    and unchanged.
  - **On your word, the CHEATS ON · NO SCORES badge's text is centred** in its pill (`game/src/extras/extras.ts`):
    it sat low, with 8 px of yellow above the capitals and 2 below; now 5 and 5 (8 and 9 at the sides).
- **Batch 15, the game's core: done 6 December.** 5 classes reviewed: `GameWrapper`, `GameOverSequence`,
  `GlobalSettings`, `Main` and `InputManager`.
  - **All match**, and nothing changed: the only differences from the original are the decided ones, DV1 (the record
    height is kept only when beaten) and DV8 (no record from a cheat or test-level game).
  - **Kept as in the original:** an award earned twice in one game asks for its "not given" sound, which is empty
    for some awards; `GameOverSequence` keeps counting for 12 seconds after the game is gone and stops showing the
    score once there is no world; the unused `_testingStep`, `fakeDeath`, debug draw and `NullRenderer` branch.
  - `tests/unit/gamecore.test.ts` covers the game-over sequence second by second (OUT OF ENERGY at 1 s; the score
    with its commas at 3 s for 4 s, then every second for 2 s; with a record, NEW HEIGHT RECORD! at 3 s and the score
    from 5 s; nothing once the game is gone) and the input manager (keys, the mouse as key 999, the wheel's +3 or -3
    read once, every key forgotten when the window loses focus, the mouse position).
  - **Played** on the test level with sound off, no errors: the opening (the scene shown at the first step, the
    camera's inertia from step 49); P, a mouse press, and the window losing and getting focus pause and resume, with
    the scene frozen into one picture and PAUSED shown; the number keys pick weapons; six waves, one widening the
    arena (window and cage) from 20 to 20.5 m; kills counted within 1.5 s and their award sounds; the game-over
    sequence (OUT OF ENERGY at 1 s, the score at 3 s, the game over at 8 s) to the high-score box with its
    NO SCORE SAVED: TEST LEVEL notice, and back to the menu. Saved data restored and unchanged.
- **Batch 16, the box2dgame bases: done 6 December.** 23 classes reviewed: `World`, `WorldStepDetails`,
  `WorldContactListener`, the actor bases (`Actor`, `BaseActor`, `BallActor`, `CharacterActor`), the five events, the
  nine physics types and the two utils.
  - **All match**, and nothing changed.
  - **Kept as in the original:**
    - the world takes in one new actor per step (a wave's robots come in over several steps);
    - damage dealt while the world is dealing damage (by a `takeDamage`) is dropped when the queue is cleared;
    - `PointUtils.isValid` refuses a point only when both coordinates are NaN (it tests with `||`);
    - `FixtureDefinition`'s `material` getter swaps restitution and density (never read by the game);
    - `PolygonDefinition.getIndexes` and `CircleDefinition._circShape` are unused.
  - `tests/unit/world.test.ts` covers the world's queues (one new actor a step and in order, an actor removed at
    once and gone at the next step, one still waiting dropped from the line, damage after the physics step, an
    actor out of health removed) and the types (`isValid`, `Material` and the getter's swap, a box's corners, a
    regular polygon's corners).
  - **Played** on the test level with sound off, no errors: three crazy guns came in one a step (the queue reached 3),
    365 contacts in four seconds of fire, two guns destroyed. Saved data unchanged.
- **Batch 17, the controls: done 6 December.** 22 classes reviewed: the nine box2dgame actions, the five
  scrapattack actions, the three motion configs, `CharacterController` and `HeroController`, and the state machine
  (`FiniteStateMachine`, `State`, `Transition`).
  - **All match**, and nothing changed.
  - **Kept as in the original:** in the air, a released movement key asks RoboMe to stand (the walking step runs
    after the air step); the jetpack fires only while RoboMe falls or once it is already burning; the controller's
    `left`, `right` and `down` flags are never used.
  - `tests/unit/controls.test.ts` covers the hero's controller (a jump once per press of up; stand, or walk while
    only one of left and right is held; duck and stand; the jetpack in the air; aiming at the mouse in metres,
    shooting and the stop on release; a weapon change once per key press and one step per wheel turn) and the timed
    transition (on to the next state after its duration, again from 0 when entered again, never with a negative
    duration).
  - **Played** on the test level with sound off, no errors: the arrow keys and A walk, W jumps, down ducks and
    stands, up held while falling fires the jetpack, E and Q change weapon once per press. Saved data unchanged.
  - The full check's first run lost the boot smoke test to a 30 s page load while the PC was busy (the other smoke
    tests ran three to six times slower than usual); the smoke tests passed when run again.
- **Batch 18, the terrain and the utils: done 6 December.** 18 classes reviewed: the terraingame classes
  (`TerrainActor`, `TerrainAwareActor`, `AABB`, `TerrainSurface`, `Box2DTerrainBlender`), twelve scrapattack utils
  (`RobotFactory`, `RobotPartFactory`, `ExplosionRayCast`, `ExplosionResult`, `PersistencyManager`, `ClassUtil`,
  `NumberUtils`, `CategoryBits`, `Oscillation`, `Pulse`, `PointOscillator`, `YoMeLoader`) and `AssetLoader`.
  - **All match.** Coercions so the classes match the original on their own (trap 1), with no change in play:
    `TerrainSurface.extendLeft`, `extendRight` and `bulldoze`; `PersistencyManager.setPlayCount`;
    `RobotPartFactory.createWheel`'s side count; and the level and index parameters of `RobotFactory`'s create
    methods.
  - **Kept as in the original:**
    - the blender lowers a step of more than 1 m by 1 m once on each pass, so debris leaves a short ramp at its
      sides, not a smooth slope;
    - `TerrainSurface.getPolygonNodes` never adds its bottom margin (`!m == -1` is always false);
    - `AssetLoader.load` given one URL loads `undefined` (it is never used by the game);
    - `YoMeLoader` is a stub: the portal's avatars are absent and the standalone path never makes one (PLAN 4.7).
  - `tests/unit/terrain.test.ts` covers the surface (the grid, interpolation, the highest and lowest points, the
    polygon, bulldozing both ways, extending), the blender (a box raises the columns under it to one step above its
    top, with its ramps; a blend that would bury the protected hero is refused and the surface left as it was),
    `AABB.union`, `bin2uint`, the play count, `ClassUtil` and the robot wheels.
  - **Played** on the test level with sound off, no errors: saws, crazy guns, a blimp and junk destroyed; their
    debris merged into the pile 36 times in 203 tries (the rest would have buried RoboMe), the pile rose from 16 to
    13.8 m and the score to 105 ft, and the cage's top followed it. Saved data unchanged.
- **Batch 19, the library code: done 6 December.** 8 classes reviewed: Adobe's `Tween`, `TweenEvent` and the
  `Regular` and `Quadratic` easings, the mouse-wheel `MouseScrollDispatcher`, `MacMouseWheelHandler`, and the
  `GlobalMouse` and `GlobalMouseEvent` pair.
  - **All match**, and nothing changed. The page scripts of `MacMouseWheelHandler` and `MouseScrollDispatcher`, and
    `GlobalMouse`'s helper SWF, were already left out under DV4; as in the original, no global mouse event ever
    arrives.
  - **Kept as in the original:** a tween by frames reaches its end value on its last frame and says it has
    finished one frame later; a wheel turn in the same direction as the last waits for the dispatcher's 100 ms
    timer, and turns within 200 ms of the last taken are ignored.
  - `tests/unit/library.test.ts` covers the easings, `Tween` (by frames, by seconds on the game clock, a timer tween
    with no property, `continueTo`, looping, a duration of 0), `DelayedTween`'s wait and a stop during it, and the
    scroll dispatcher's timing.
  - **Played** on the test level with sound off, no errors: wheel turns sent to the stage changed weapon (down to
    the previous, up to the next, the same direction through the repeat timer, two turns within 200 ms as one); the
    HUD's height label faded in on its tween (0.25 at half time, eased in) and went at 1.5 s. Saved data unchanged.
- **The second pass is complete: all 307 classes are reviewed** (19 batches, 6 December), with 2 replaced (the
  embedded font). Every batch met its gate: each class reviewed beside the original, the feature played, and the
  parity lint's 27 findings unchanged and explained. What it changed in the game: int and uint coercions (no change
  in play), DV12 (music channels stopped when faded out) and comments; no other real bug in the port was found.
- **Phase 6 closed on your word, 6 December 2026** ("Close phase 6 and start phase 7").
- **Website additions, on your word (5 December), with the site public on GitHub Pages:**
  - **No audio warning:** the page made its `AudioContext` when the menu's music started, before any click, and the
    browser warned ("The AudioContext was not allowed to start"). The context is now made at the first click or key
    press. Sounds asked for before then wait and start at it, as they did in the suspended context, so what is
    heard is the same. Checked: no context and no warning before the click; one channel playing after it.
  - **Loading indicator** (`game/index.html`): shown before any script arrives, with the megabytes loaded so far,
    until the game is ready. It shows a message instead if loading fails. A smoke test slows every request; another
    removes the game data and checks the message.
    - The smoke test also found that the byte counter kept running after the indicator was removed and threw on
      every later download. Fixed.
  - **Start screen, on your word (6 December):** once loaded, the indicator becomes a CLICK TO PLAY screen over
    the dimmed title screen. The click, a press anywhere on it, or a key starts the sound inside that gesture, so
    the menu's music plays from its start with the menu instead of at some later click. The starting key does not
    reach the game. Browsers that report sound as already allowed (`navigator.getAutoplayPolicy`, Firefox) skip
    it. Checked: no audio before the click; after it, the context running and the title music playing. The smoke
    tests press it, and one starts with a key.
    - Found while testing: a download finishing after load could overwrite the start screen's words with the
      byte count; the counter now stops at the start screen.
  - **MAIN MENU on the pause screen** (DV10). On first use, quitting left the session statistics sampling a
    destroyed RoboMe every second; the quit now stops them, as game over does.
  - **Link previews:** Open Graph and Twitter tags, and a 1200×630 card of the title screen
    (`game/scripts/social-preview.mjs`, `game/public/social-preview.png`). A smoke test checks the tags and that the
    picture is served.
- **The page's additions drawn in the game, on your word (6 December):** "make the buttons and menus we added part
  of the game UI instead of being separate from the game as HTML", with the high-score box included. The CLICK TO
  PLAY screen, the loading indicator, the volume and FPS chips and the test level's panel stay page HTML.
  - **A layer on the game's stage** (`game/src/ui/root.ts`), kept as its top child. Its widgets are built from the
    game's own display classes (`widgets.ts`): text fields in the HUD font `f0`, and SimpleButtons, so the stage
    gives them over and down states and the hand cursor. mouseDown, click and mouseWheel stop at the layer, so a
    click on an addition neither fires, nor resumes a paused game, nor scrolls weapons; mouseUp goes on.
  - **The menu buttons** are the game's own DOWNLOAD WALLPAPERS and PLAY MORE GAMES, with their art kept, their
    labels replaced and the menu's handlers taken off (`takeOverMenuButton` in `extras/game.ts`). DEBUG LEVEL and
    NORMAL GAME are on two lines, as the menu's HIGH SCORES: in the HUD font they are too wide for one, and the
    art's own label font has no V.
    - **Fixed on your report (6 December):** the pressed state showed the old label (PLAY MORE GAMES under
      SETTINGS). Its art has two background layers, not three, so keeping each state's first three children kept the
      old label there. Now each state keeps the children the size of the button's hit shape (the art's layers) and
      loses the rest. Each relabelled button reports what its states hold besides the art, and the smoke test
      expects only the new label in all three.
  - **The settings box, cheat menu, badge, CHEATS button and MAIN MENU** keep the HTML versions' look and places.
  - **The high-score box** is drawn in the game too. Its name field (`textEntry.ts`) draws text, caret and
    selection, and takes the typing through an invisible page input laid over it, so keyboard layouts, accents,
    paste and phone keyboards work. CLOSE also answers Enter, Space and Escape.
  - **Runtime:** `Graphics.drawRoundRect` and `drawCircle` (Flash API the game never calls). On the test level the
    name field's input counts as the focused stage (`runtime/input.ts`), and the focus is followed page-wide.
  - **Tests:** `window.__rrUi` lists the named widgets with their text and stage rectangle; the smoke tests click
    the canvas through it (`tests/smoke/ui.ts`). A new smoke test types a name into the box; a unit test covers
    the two shapes.
  - **Checked** with sound off in the browser: the menu buttons in the game's art, SETTINGS and its switches
    (the setting written and put back), a click outside closing it, DEBUG LEVEL and NORMAL GAME, the CHEATS menu
    with its switches and actions, MAIN MENU with its hover state, the save box with typing, the caret, arrow keys
    and Enter, the table, CLOSE and Escape. Saved data was put back as it was.
  - **Known:** on the test level the first click on an unfocused stage only focuses it, so it does not reach the
    additions either, as you asked for the game. Screen readers no longer see these buttons as buttons.
- **Fixed on your word (5 December):**
  - **DV1 in the code:** `GameWrapper.finishGame` writes the record only when nothing is saved yet or the height is
    higher (inside DV8's check).
    - Checked in memory, with the real record put back and the save caught by a counter: saved 500 and game 100
      kept 500; saved 50 and game 100 gave 100; nothing saved gave 100; a cheat game kept 50.
  - **Cheat games and the record:** a cheat or test-level game that passed the stored record mid-play still saved
    it. Now `setPlayerScore` neither saves nor announces a record in such a game, and the game-over screen shows
    none (DV8).
    - Checked in memory with the real value put back: in a test-level game, passing a low record gave no message
      and changed nothing in memory or in storage.
    - With scores on (the save replaced by a counter) it still gave "NEW HEIGHT RECORD!" and one save.
  - **The test level's boss:** it has presets for the bosses the game sends: saw, bazooka and flamethrower at
    strength 1, and later bosses with all five weapons. The first boss is the default, replacing the guns-only
    one the game never sends. Spawns checked against the waves' weapon strings: `00001`, `00010`, `11111`.

### Phase 7: portal replacements and screens

Services facade per your answers in section 3. Menu, credits, highscores, game over, pause, instructions,
version label, audio toggle.

**Results so far:**

- **Already in place from earlier work:** local high scores (DV6), settings and cheat mode (DV8), MAIN MENU on the
  pause screen (DV10), all drawn in the game since 6 December.
- **Awards, on your word (6 December): DV11.**
  - `game/src/services/awards.ts` keeps the awards earned in local storage (`roborampage:awards`, with dates);
    `GameServices.giveAward` answers SUCCESS with the award for a new one and FAIL for one earned before, as the
    portal did, so the game's own `AwardsManager` plays the "new award" and "on max" voices. A game that saves no
    score earns none (the offline answer).
  - A banner under the HUD shows each new award for 3.5 s (`awardBanner.ts`), one after the other.
  - The high-score box's table view has HIGH SCORES and AWARDS tabs; the awards tab lists the 12 with a medal, the
    name, what earns it and the date. The tab labels shrink to fit the box (the HUD font is wide).
  - Tests: the store, the service's answers and the voice path in `tests/unit/awards.test.ts` (the earlier test
    expected the offline answer and changed); a smoke test opens the awards tab with two awards preset.
  - **Checked** with sound off on the game page, with cheat mode off for the test and your saved data put back:
    awards asked for through the game's own path (World, GameWrapper, AwardsManager) were stored; a new one asked
    for the "new award" voice and showed the banner, one earned before asked for its "not given" answer; the tab
    showed them with dates. The list's date column was first too narrow and is fixed.
- **Credits screen: checked.** `BaseScreen` matches the original; the screen shows the SWF's credits art (the same
  11 names and roles as JPEXS's export of the symbol), and BACK returns to the menu, with no errors.
- **Phase 7 started on your word, 6 December 2026** ("Close phase 6 and start phase 7"). The three items left were
  checked on the test level with sound off and your saved data unchanged:
  - **Version label: a port bug, fixed.** The original paints "v1.0.9" faintly on the dropship's hull at the
    menu's top left, tilted back (`reference/projector/01-main-menu.png`); the port showed nothing there. The menu
    sets the text of `txtVersion` inside the dropship's `mcVersion`, and both sit left of the ship's origin, off the
    stage. What moves the label onto the hull is `splashscreen_fla.DropShip_6`, the class Flash Professional made
    for the dropship symbol: its constructor gives `mcVersion` a one-frame AnimatorFactory3D motion with a Matrix3D
    (a move of about (84, 47) and a tilt back). No game code names the class, so the port map had dropped it as
    "not used by the game code"; but Flash makes an instance of it for every dropship placed. It is the only
    timeline class in the main SWF (the asset SWFs' frame scripts are `stop()` only).
    - **Port:** `game/src/game/splashscreen_fla/DropShip_6.ts`, registered for the symbol before `assets.swf` loads
      (imported by `Main`). The port's display list is 2D, so the motion becomes the 2D matrix that best matches
      Flash's drawing of the Matrix3D with the stage's default perspective (field of view 55°, focal length 576 px,
      centred on the stage), at the menu's dropship position: within 0.5 px over the text
      (`tests/unit/dropship.test.ts`). The ship's bob of ±3 px changes Flash's perspective by less than 0.2 px.
    - **Checked:** "v1.0.9" now shows on the hull where the original has it, tilted, at the same faint strength
      (multiply at alpha 0.2, from the placement).
    - The port map lists the class as ported and reviewed (310 to port, 308 reviewed, 2 replaced). The parity lint
      lists it too (28 classes with something missing): its motion code is replaced by the fitted matrix, and its
      Matrix3D numbers are in a comment, which the lint does not read.
  - **Sound toggle: matches.** The speaker button at the bottom right (`TopLayerClass`) switches to its "off"
    frame and sets the game's volume to 0 (the title theme went from 0.9 to 0), and back to 1 with frame 1. It stays
    above every screen. A volume change while paused is lost, as in the original (batch 11).
  - **Instructions: match.** The original has no instructions screen (the generic menu's INSTRUCTIONS button and
    its screen are not in this game); its instructions are two pictures from `instructions.swf`, shown by the waves
    with their voices: MOVE (arrow keys) and SHOOT (mouse) 4 s into the welcome wave, after WELCOME TO ROBO RAMPAGE!,
    with "Use mouse to shoot and arrow keys to move"; and USE MOUSE WHEEL TO CHANGE WEAPONS 5 s into the fourth wave,
    with its voice. Both showed at those times, with no errors.
  - **So every item of this phase is done:** menu, credits, high scores and awards, game over, pause, instructions,
    version label and sound toggle. The phase closes on your word.

### Phase 8: parity QA and hardening

A checklist generated from the port map and the architecture notes: every enemy, weapon, bonus, award, wave type,
screen and sound trigger. Run against the port, and against the reference where one exists. Plus: animation and
reload timings from the constants, a 30-minute soak with flat memory, integrated-graphics performance, the four
browsers, window resize, focus loss, audio unlock, an empty error log.

**Gate:** your sign-off on the checklist, with deviations listed.

### Phase 9: package

Production build, size report, README with build and run instructions, tag v1.0. Nothing is published unless you ask.

---

## 8. How mistakes are prevented

1. **Evidence before decisions.** The plan is built on the inventory, and the inventory already overturned one
   assumption (AS2). Each later phase starts by measuring.
2. **Originals are immutable.** Hash manifest, read-only folder, the zip is never written to.
3. **Generated and hand-written files are kept apart**, and every pipeline step is repeatable and checked by hash.
4. **Reconciliation.** Every extraction is counted against the independent inventory. Nothing is lost silently.
5. **The port map is the single record of progress.** A class is `todo`, `ported`, `reviewed` or `verified`.
   I do not remember earlier sessions on my own, so each session starts from this file and the status table above.
6. **Two-pass rule.** Porting a class and reviewing it are separate passes. The review reads the TypeScript beside
   the AS3 and the class's trap census, line by line. A class is not `reviewed` until that pass is done.
7. **Structural parity lint** (advisory tool): per method, the numeric and string literals and the member names in
   the original P-code are compared with those in the TypeScript. A mistyped constant or a forgotten call shows up
   in the report.
8. **Constants by tool, not by hand** where possible (`GlobalSettings`, `b2Settings`, weapon and enemy configs).
9. **One command, `npm run check`**, before every commit: types, lint, unit tests, asset parity, smoke test.
10. **No behaviour changes while porting.** Every intended difference is in `docs/deviations.md`.
11. **Stubs are loud.** Anything not yet ported logs when it is called.
12. **Small commits**, one unit each, naming the original class. Milestones are tagged.
13. **Stop and ask** when data is missing, when decompiled code is ambiguous, or when the code and the running
    original disagree. I do not fill gaps with invention.
14. **Honest reporting.** Each session ends with what was done, what was verified and how, and what was not.

---

## 9. ActionScript 3 to TypeScript trap list

These are the places where a line-for-line translation compiles and still behaves differently.

| # | In AS3 | What goes wrong | Rule |
|---|---|---|---|
| 1 | `int` and `uint` variables truncate or wrap on every assignment | A TypeScript `number` keeps the fraction: wrong indices, counters, positions | Every `int`/`uint` declaration gets an explicit `\| 0` or `>>> 0` wherever the value can be fractional or out of range. The census lists them per class |
| 2 | Defaults: `int` 0, `Number` NaN, `Boolean` false, objects null | Uninitialised fields are `undefined` | Every field and local gets the AS3 default written out |
| 3 | A method passed as a callback stays bound to its object | `this` is lost; `removeEventListener` silently fails with a re-bound function | Handlers are arrow-function fields or bound once in the constructor |
| 4 | `as` yields null on a mismatch; typed assignment coerces | A TypeScript cast does nothing at run time | `as` becomes an `instanceof` check wherever the code relies on the null |
| 5 | `for each` / `for in` over objects and `Dictionary`; object keys allowed | Different order; plain objects cannot take object keys | `Dictionary` becomes `Map`. Loops whose order could matter are flagged in the port map |
| 6 | `sortOn`, sort flags, unstable sort, `Vector` range errors | Different order on ties, silent out-of-range writes | Explicit comparators that reproduce the flags |
| 7 | `ENTER_FRAME` reaches every listening object, on the display list or not, and Flash runs a fixed sequence each frame (playhead advance, `enterFrame`, child construction, frame scripts, render) | Handlers run in a different order or not at all | The exact sequence is looked up in Adobe's documentation and written into `docs/architecture.md` in Phase 2, not recalled from memory. The layer implements it, with tests |
| 8 | Clips play and loop by themselves, frames start at 1, children exist only on frames that place them, loaded SWFs run at the host's 60 fps | Animations at the wrong speed, null children | The timeline player reproduces each rule, one test per rule |
| 9 | Rotation in degrees, positions stored in twentieths of a pixel, `width`/`height` setters rescale, `mouseX`/`mouseY` are local | Drift and off-by-scale errors | Flash-named properties with Flash units in the layer |
| 10 | `ColorTransform` has multipliers and offsets | A tint only multiplies | One helper chooses tint or colour-matrix filter. Offsets are never dropped |
| 11 | `BitmapData.draw/copyPixels/merge/applyFilter/fillRect`, `Graphics.beginBitmapFill`, even-odd fills | No direct equivalent | Every call site is in the API census and ported against a tested helper |
| 12 | `getTimer`, `Timer`, `setTimeout` follow the wall clock | Pausing and background tabs break timing | All three run on the game clock (deliberate deviation, 4.3) |
| 13 | The release player swallows an exception per event handler and carries on | A port that throws may stop, or hide the same error | Dispatch catches per handler and logs; the dev overlay makes errors impossible to miss |
| 14 | Static initialisers run lazily per class | ES modules run them at import time; circular imports see `undefined` | No cross-class references in static initialisers; statics read from assets are filled on first construction; base classes never import subclasses; import cycles only where nothing that runs while modules load (`extends`, static code, top-level statements) joins two of their modules, checked by `npm run cycles` (changed in Phase 5: the state machines need cycles) |
| 15 | `getDefinitionByName`, `getQualifiedClassName`, `describeType` find classes by string | Minifiers rename classes | Explicit name-to-class registry. Never `constructor.name` |
| 16 | `Sound.play()` returns a channel or null; embedded MP3 loops are seamless; no autoplay limits | Gaps in loops, silence until a click | Wrapper mirrors the API; loops trimmed by sample count; unlock on first click |
| 17 | Number formatting, `Math.round` on negatives, `%` on negatives | Nearly identical, not guaranteed | Unit tests on the helpers that format score and height |
| 18 | Flash key codes; the page does not scroll | Arrows, space and wheel scroll the browser page | Map to the key codes the game's `InputManager` uses; prevent default for game keys |
| 19 | Decompiler output: `_loc1_` locals, some methods unstructured or missing | Misread logic | P-code sits beside the AS3 for every class; flagged methods are ported from P-code and reviewed twice |
| 20 | Field initialisers (`var a:int = 10;`) are compiled into the constructor and run **before** the `super()` call. **Confirmed in Phase 1** from the bytecode (`reports/decompile-health/constructor-init-order.md`): in `b2Body` the four `= new ...()` initialisers come before `constructsuper` and the first statement of the constructor after it (checked against the Box2DFlash 2.1a source: `b2Body.as` declares these four fields with `= new ...()`, and `m_flags = 0;` is the first statement of its constructor); a plain constant sits in the field itself and is set earlier still (270 of 1,990 fields). 63 constructors have nothing but such initialisations before the super call, 26 of them in derived classes. **The same was also written by hand:** in 54 more constructors (51 in derived classes, among them many actors, boss states and sprite controllers) the programmer's own statements use `this` before `super(...)`, directly or through an unqualified name, for example `_builder = param3; _cage = param2; super(...)` in `CrazyGun` | In JavaScript field initialisers run **after** `super()` returns. If a base constructor calls a method the subclass overrides, that method sees `undefined` fields, and anything it stores in a subclass field is overwritten by the initialiser afterwards. And `this` cannot be used before `super()` at all, so a statement that sets a field before `super(...)` cannot be carried over as it stands | The port map flags every base constructor that calls an overridable method. In those class families the initial values are assigned in a hook that runs first, not in field initialisers; the hook also takes the statements the original runs before `super(...)`. The report lists the 77 derived classes concerned. The convention and the compiler setting for class fields are fixed in Phase 2, with a test. Found in Phase 5 with the boss: a base field with a plain constant start value that a subclass sets before `super(...)` gets its start value on the prototype instead (`BossState`, `docs/port-conventions.md`). Found on your third play: pre-super code runs only in a family whose root runs it (`AS3Object` or `FixtureDefinition`); `DroneBopperBuilder` used it under `ActorBuilder` and its factory was never set. `tests/unit/presuper.test.ts` now checks every class |
| 21 | A subclass may reuse any name the Flash runtime keeps internally | The port's own runtime keeps its state in underscore fields on display objects; a game class with a field of the same name overwrites it | Runtime internals get names no game class uses (`_displayDepth`, `_stageRef`). Found in Phase 5 (`_depth`, `_stage`) |
| 22 | `override function get x()` alone keeps the base class's setter (and the other way round) | A JavaScript accessor with one half has no other half: the assignment fails or the read gives `undefined` | Write the missing half out, calling `super` (`docs/port-conventions.md`, "Accessors and private names"). Found in Phase 5 |
| 23 | Each class's `private` members are separate, so a subclass may use a private name its base class uses | TypeScript refuses it (TS2415) | Rename the subclass's field to `<class>_<field>` (`explosion_velocity`); the compiler finds every case |
| 24 | A linked bitmap class is made at the library image's size; its constructor's width and height are ignored (`new TerrainTexture01(0, 0)`) | A plain `BitmapData(0, 0)` throws "Invalid BitmapData" | The runtime makes linked bitmaps at the image's size (`linkAssetSize`). Found in Phase 5 |
| 25 | A mask clips to its shape's coverage | PixiJS masks with a Container by stencil, so each rasterised quad clips as its whole rectangle | A mask of one quad masks with that Sprite (by alpha); a morph mask refreshes its parent's mask group (`flash/display/flashMask.ts`). Masks of several quads still clip as rectangles: watch for them. Found in Phase 5 (energy bar) |
| 26 | An object with `mouseEnabled = false` does not stop the mouse: the objects below it are still tried, and only when none takes the event does its parent get it | A hit test that ends at the first object hit gives the click to the parent, and the button underneath never gets it | `Stage`'s hit test goes on below such an object (unit tests in `tests/unit/flash/display.test.ts`). Found in Phase 5 (pause button under HUD's danger overlay) |

---

## 10. Risks

| # | Risk | Level | Handling |
|---|---|---|---|
| 1 | `waves.json` cannot be found | Closed | Found in the second copy; valid and consistent with the game files (2.6) |
| 2 | The original cannot be run as a reference | Medium | Tiers 1, 2 and 4 do not need it; your projector or footage for feel. The archive item being set up for Ruffle is encouraging, not proof |
| 3 | Some methods decompile badly | Medium | Health report, P-code, parity lint |
| 4 | Physics feels different | Medium | Same-lineage library, constants and patch comparison, fixed step, side-by-side |
| 5 | `BitmapData` drawing paths | Medium | Spiked in Phase 2 before commitment |
| 6 | Timeline fidelity (tweens, masks, colour offsets, blends, glows) | Medium | Data-driven player, pixel parity for every frame |
| 7 | Translation slips (section 9) | Likely, each one small | Censuses, lint, two-pass review, tests |
| 8 | Audio: unlock, loop gaps, 80 sounds, pooling | Low to medium | Section 4.5 |
| 9 | Fonts: metrics and licences of the embedded fonts | Low | Static text is rasterised; dynamic fields compared visually; licence question raised before shipping |
| 10 | Scope creep | Medium | Section 4.2 and the deviations log |
| 11 | Lost context between sessions | Medium | Port map, status table, per-session report |

---

## 11. Milestones

| | Milestone | You get |
|---|---|---|
| M0 | Phases 0 and 1 | Decompiled source and extracted assets in the project, reconciled |
| M1 | Phase 2 | Architecture notes, port map, stack decision |
| M2 | Phases 3 and 4 | All art and sound in web formats, parity report, animation test page |
| M3 | Phase 5 | First playable build |
| M4 | Phases 6 and 7 | Feature-complete game |
| M5 | Phases 8 and 9 | Signed-off release build |

Effort is not estimated in days here. After M0 the code is counted in lines, and after the spike the cost of the
compatibility layer is known; that is the honest point to estimate.

---

## 12. Working agreement

- I ask before every download, and before any lookup outside this PC that names the game.
- I change nothing outside this project folder. Tools keep their downloads, caches and settings in `.tools/`.
  One slip happened in Phase 0: npm's own cache folder in the user profile received npm's debug logs and
  72 MB of package descriptions. Both were removed again on 3 December 2026 (`docs/toolchain.md`).
- Commits are local. Nothing is pushed or published unless you ask.
- Sessions start from this file and `docs/port-map.csv`, and end with a short report: done, verified, not verified.

---

## Appendix A: decompiler commands

Written from the JPEXS command-line reference for the installed build, 26.6.0 (help texts saved in
`.tools/jpexs/`, see `docs/toolchain.md`). **Run in Phase 1 on 3 December 2026: every command below works as
written**, first on one small asset SWF, then on all 16. `tools/extract_swfs.py` runs them, adds
`-config parallelSpeedUp=false -onerror abort` to each, and three timeouts to the exports. `OUT` and
`FILE.swf` are placeholders, `FFDEC` stands for `.tools\jpexs\26.6.0\ffdec.jar`.

```
java -jar FFDEC -format "script:as" -export script OUT\as FILE.swf
java -jar FFDEC -format "script:pcode" -export script OUT\pcode FILE.swf
java -jar FFDEC -format "image:png,sound:mp3_wav_flv,font:ttf" -export "image,sound,font,symbolClass" OUT\assets FILE.swf
java -jar FFDEC -format "shape:svg,text:svg,morphshape:svg,button:svg" -export "shape,text,morphshape,button" OUT\vector FILE.swf
java -jar FFDEC -format "sprite:png" -export sprite OUT\frames FILE.swf
java -jar FFDEC -swf2xml FILE.swf OUT\FILE.xml
```

Added in Phase 1, for the wording of the texts:

```
java -jar FFDEC -format "text:formatted" -export text OUT\text\formatted FILE.swf
java -jar FFDEC -format "text:plain" -export text OUT\text\plain FILE.swf
```

Found in Phase 1 (details in `docs/extraction.md`):

- `-select all:1` crashes this build with a `NullPointerException`. Frames are selected with explicit ids,
  `-select 12:1,17:1`.
- `-config` silently ignores keys that hold a number. Timeouts go through `-timeout`, `-exportFileTimeout`
  and `-exportTimeout`, and the script reads the settings back with `-listconfigs` before it starts.
- The P-code export leaves out the bodies of anonymous functions.

JPEXS is started with `APPDATA` pointed at `.tools\jpexs\home`, so its settings stay inside the project.

The comma-separated lists are quoted because PowerShell otherwise splits them into separate arguments. The
extraction script passes arguments as a list and is not affected.

Useful options: `-onerror (abort|retry <N>|ignore)`, `-timeout <N>`, `-exportFileTimeout <N>`, `-selectclass`,
`-zoom <N>`, `-exportembed`, `-stat`.

## Appendix B: regenerating the inventory

```
python -I -u tools\swf_inventory.py "F:\Robo Rampage.zip" reports\inventory games/ gameloader
```
