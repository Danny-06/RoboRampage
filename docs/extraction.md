# Extraction and decompile (Phase 1)

What is in `extracted/`, how it was made, how it is checked, and what the decompiler does that the port has to
know. Everything here was measured on 3 December 2026 with JPEXS 26.6.0 and OpenJDK 17.0.12.

## Run it

All commands from the project folder. Python needs no packages.

| What | Command | Time |
|---|---|---|
| Extract the 16 game SWFs | `python -I -u tools/extract_swfs.py extract . <new folder> <log folder>` | 3 min |
| Check a folder against its own checksum list | `python -I -u tools/extract_swfs.py verify extracted` | under 1 min |
| Compare two extractions file by file | `python -I -u tools/extract_swfs.py compare extracted <other folder>` | under 1 min |
| Reconcile against the inventory | `python -I -u tools/reconcile_extraction.py . extracted reports/reconcile` | 1 to 2 min |
| Decompile health report | `python -I -u tools/decompile_health.py . extracted reports/decompile-health` | 30 s |
| Constructors and `super()` (trap 20) | `python -I -u tools/constructor_init_order.py . reports/decompile-health` | under 1 min |
| Size of the decompiled source | `python -I -u tools/source_size.py extracted reports/decompile-health` | a few seconds |
| Self-test of the checks | `python -I -u tools/selftest_phase1_checks.py . extracted .tools/scratch/selftest reports/selftest` | 5 min |
| Box2D against Box2DFlash 2.1a | `python -I -u tools/box2d_compare.py . .tools/box2dflash/2.1a/Source reports/box2d .tools/scratch/box2d` | a few seconds |
| The JavaScript library against the game's Box2D | `python -I -u tools/box2dweb_compare.py . .tools/box2dflash/2.1a/Source .tools/box2dweb/2.1.0-b/package/box2d.js reports/box2dweb .tools/scratch/box2dweb` | a few seconds |
| The TypeScript descriptions against the library and the game | `python -I -u tools/box2d_types_compare.py . .tools/box2dflash/2.1a/Source .tools/box2dweb/2.1.0-b/package/box2d.js .tools/types-box2d/0.0.39/box2d/index.d.ts reports/box2d-types .tools/scratch/box2d-types` | under a minute |

`extract` refuses to write into a folder that is not empty. To make `extracted/` again, extract into a new
folder and compare, or delete `extracted/` first. The baseline log is `reports/extract/extract-log.txt`; the
decompiler's raw console output per run lands in `reports/extract/raw/`, which git ignores.

The extraction is repeatable: three runs, one of them an hour before the other two, gave 8,747 byte-identical
files (`reports/extract/repeatability.txt`).

## What the extraction script does

`tools/extract_swfs.py` takes the 16 game SWFs from `original/` (after checking them against
`original/SHA256SUMS`) and runs the decompiler eight times per SWF, 129 runs in all:

| Step | Decompiler arguments | Output below `extracted/<swf>/` |
|---|---|---|
| ActionScript | `-format script:as -export script` | `as/scripts/<package>/<Name>.as` |
| P-code | `-format script:pcode -export script` | `pcode/scripts/<package>/<Name>.pcode` |
| Assets | `-format image:png,sound:mp3_wav_flv,font:ttf -export image,sound,font,symbolClass` | `assets/images`, `assets/sounds`, `assets/fonts`, `assets/symbolClass/symbols.csv` |
| Vector | `-format shape:svg,text:svg,morphshape:svg,button:svg -export shape,text,morphshape,button` | `vector/shapes`, `vector/texts`, `vector/morphshapes`, `vector/buttons` |
| Text | `-format text:formatted` and `-format text:plain`, each with `-export text` | `text/formatted`, `text/plain` |
| Frames | `-format sprite:png -export sprite` | `frames/DefineSprite_<id>.../<frame>.png` |
| Structure | `-swf2xml <swf> <file>` | `<swf>.xml` |

Every run gets `-config parallelSpeedUp=false -onerror abort`, the exports also
`-timeout 60 -exportFileTimeout 300 -exportTimeout 1800`. Java runs with `-Xmx1024m` and its temp folder set to
`.tools/jpexs/tmp`. A run fails the whole extraction if its exit code is not 0, if it writes anything to the
error stream, if its output does not end with `OK`, or if the decompiler's own log file grows.

Before the first run the script reads the decompiler's settings back (`-listconfigs`) and refuses to start
unless 59 settings that shape the output have the values it expects. The decompiler has no saved settings file
in this project; these are its defaults.

The script writes two files of its own: `EXTRACTION.json` (decompiler version and jar hashes, Java version,
options, settings, per-SWF file counts; no dates and no absolute paths, so it is the same on every run) and
`SHA256SUMS` (every file).

## Layout and file names

`extracted/` has one folder per SWF: `roborampage_original/` and `assets/<name>/`, `assets/weapons/<name>/`.
8,746 files, 217.6 MB:

| Kind | Files | Name |
|---|---:|---|
| ActionScript | 793 | one file per script of the bytecode, named after its public definition |
| P-code | 793 | the same names, `.pcode` |
| Bitmaps | 1,068 | `<id>.png`, or `<id>_<linkage names>.png` |
| Sounds | 80 (+1) | `<id>_<linkage names>.mp3`; plus one empty `-1.wav` in `assets/audio` (see below) |
| Fonts | 8 | `<id>_<linkage names>_<font name>.ttf` |
| Symbol table | 16 | `symbols.csv`, one per SWF |
| Shapes, morph shapes, texts | 1,151, 2, 31 | `<id>.svg` |
| Buttons | 24 | `<TagName>_<id>.../1_up.svg`, `2_over.svg`, `3_down.svg`, `4_hittest.svg` (6 buttons) |
| Texts | 31 + 31 | `text/plain/<id>.txt`, `text/formatted/<id>.txt` |
| Sprite frames | 4,700 | `frames/DefineSprite_<id>[_<linkage names>]/<frame>.png`, frames counted from 1 (258 sprites) |
| Tag structure | 16 | `<swf>.xml` |

A character that has a linkage name carries it in its file name: the name from the older `ExportAssets` tag
first, then the class name from `SymbolClass`, each after an underscore
(`2_assets.audio.VoiceWarning.mp3`, `DefineSprite_17_assets.Boss.PoopEnemiesRetracting`).

## The checks

| Check | What it compares | Result on the baseline |
|---|---|---|
| `reconcile_extraction.py` | The inventory (first reader), `tools/swfread.py` (second reader, no shared code) and the decompiler's files: tag counts, classes and all 6,228 class members by kind and name, every bitmap, sound (byte for byte against the SWF), font (every character present), sprite frame, shape, text, button, the symbol table, and the bytecode of all 5,544 method bodies in the XML | 453 checks: 448 match, 5 explained differences, 0 mismatches |
| `decompile_health.py` | Every .as file for failed, timed-out and unstructured methods; every method body of the P-code against an independent disassembly of the original bytes; every string and pooled number constant against the source | 0 failed, 0 timed out, 0 unstructured; four known deviations (below) |
| `extract_swfs.py compare` | Two extractions, file by file | identical |
| `selftest_phase1_checks.py` | Plants 31 faults in a copy and tests, in 37 rows, that each is reported by the check meant for it | all 37 reported (`reports/selftest/selftest.md`) |

The five explained differences of the reconciliation are rules written down in the tool, each with the test
that decides whether it applies: script files are not classes (594 scripts hold 572 classes in the main SWF),
the font `_sans` has no glyphs and so no TTF, the empty `-1.wav`, and the symbol table listing both linkage
tags.

## What the decompiler does that the port has to know

Found by the checks, with the places listed in `reports/decompile-health/health.md`:

1. **Negative zero is printed as `0`.** `CrazyGunBuilder.getHeadFixture` pushes `-0` twice
   (`new Point(0.53, -0)`, `new Point(-0.53, -0)`); the ActionScript and the P-code both show `0`. Port it as
   `-0`. It is the only place: no other instruction and no default value uses negative zero.
2. **Anonymous functions have no P-code in the export.** 19 function bodies (6 in `b2World`, 1 in
   `b2DynamicTreeBroadPhase`, the rest in portal and library code) appear only as `newfunction <number>`. Their
   ActionScript is there. Their P-code is in `reports/decompile-health/anonymous-functions.pcode.txt`, written
   from the original bytes by the same disassembler that was checked against the decompiler on all other bodies.
3. **Names like `developerServer#1`.** 106 places in 7 files of portal and library code, none in the game code.
   The decompiler adds `#number` where a class sees several members with one name in different namespaces.
4. **Unreachable jumps show another target** in the P-code (110 jumps in 79 methods). No effect on the port.
5. **Namespaces with a number**, `PrivateNamespace(null,"12")`: the number is the position, counted from 0,
   among the namespaces of that kind and name in the constant pool; the first one has no number. Two private
   members with the same name in different classes are different names, and this number is how the P-code says so.

Other things worth knowing:

- **Line ends are CRLF** in every text file the decompiler writes.
- **`[Embed(source="/_assets/assets.swf", symbol="symbol128")]`** above a class (232 files) is not in the SWF.
  The bytecode holds no metadata at all. The decompiler writes the line for every class that the `SymbolClass`
  tag links to a character; the number is the character id.
- **No comments, no labels.** The decompiled ActionScript contains not one comment of the decompiler and no
  labelled `break` or `continue`.
- **Local variables have no names** (`_loc1_`, `param1`): the SWFs carry no debug information.
- **Sounds.** An exported MP3 is the sound data of the tag without its first two bytes (the seek field), so
  the MP3 frames are untouched. `assets/audio` gets an extra `-1.wav` of 44 bytes: the SWF has a sound-stream
  header on its main timeline with no stream data behind it.
- **Fonts.** A TTF has 3 or 4 glyphs more than the SWF font (glyphs the decompiler adds to make a valid
  font file); every character code of the SWF font is in the TTF. Font 99, `_sans`, has no outlines in the
  SWF, so there is no file for it.
- **Sprite frames.** All frames of one sprite have the same pixel size, but a PNG does not say where the
  sprite's origin is inside it. Phase 3 has to take that from the SWF.
- **The symbol table** lists the `ExportAssets` pairs and then the `SymbolClass` pairs, so the main SWF has
  68 rows for 35 linked classes.
- **Texts are English.** `assets/instructions`: MOVE, SHOOT, CHANGE WEAPONS, USE MOUSE WHEEL TO. Main SWF:
  SCRAP ATTACK, GAME OVER, JUMPING INTO BATTLE, PLAY, CREDITS, Back, WALLPAPERS, DOWNLOAD, PLAY MORE GAMES,
  HIGH SCORES, FLAMETHROWER, MINIGUN, BAZOOKA, TAZER, ENERGY, PAUSED, CLICK TO CONTINUE!, and the placeholders
  of dynamic fields (`preparing`, `wave titles`, `123`, `junk drop`). Some titles are stored letter by letter
  (`P | L | A | Y`), which is how they were laid out.

## Box2D: the game's copy against the published source

`tools/box2d_compare.py` compares the 92 Box2D classes in the game with the source of Box2DFlash 2.1a
(`.tools/box2dflash/2.1a/`, see `docs/toolchain.md`). Result in `reports/box2d/box2d-vs-upstream.md`:

- Classes, members, types, parameters, default values and starting constants are the same. This part is read
  from the bytes of the SWF.
- Of 812 method bodies, 798 are the same statement by statement as the decompiled source, 12 are the same code
  written differently by the decompiler, and **2 are changed**: `b2ContactFactory.Create` (a second look into
  the contact pool, with the fixtures swapped) and `b2World.SolveTOI` (the loop stops once it has counted more than 2,000 rounds).
- The two changes are kept as edits in `tools/box2d_game_changes.json`. The tool applies them to a copy of the
  upstream source and checks that the result is the game's code. The same file holds the 12 bodies that were
  read by eye, each with the exact differences it was read for; if the decompiler output or the tool
  changes, such an entry stops applying and the tool says so.
- The tool tests itself on every run: 11 changes planted in a copy of the upstream source, all reported.

What the statement-by-statement comparison leaves out is listed at the top of the report. The main gap: it
does not see where brackets are.

The decompiler habits this comparison had to learn are worth knowing when reading decompiled code against
its source:

- `if (x) continue;` comes back as the rest of the loop inside `if (not x) { ... }`.
- A loop that ends with `if (x) break;` comes back as a loop with the turned-around condition; a `for(;;)`
  block that runs once comes back as an if/else chain.
- `var v = e; return v;` comes back as `return e;`, and two assignments of one value as `a = b = e;`.
- `X++` on a static variable comes back as `t = X + 1; X = t;`, and `list[n++] = v` with an extra variable
  that holds the old `n`.
- `int(...)`, `uint(...)`, `Number(...)` appear wherever the compiler converted a value on its own.
- Every local variable that is declared without a value or inside a block is shown at the top of the method
  with the value it has anyway (`null`, `0`, `NaN`, `false`).
- A method with an inner function is shown with its parameters copied into named variables and the inner
  function defined first.

## The JavaScript library (box2dweb) against the game's Box2D

Done after Phase 1, for PLAN.md 4.6. `tools/box2dweb_compare.py` compares `box2d.js` of `box2dweb` 2.1.0-b
(`.tools/box2dweb/`, see `docs/toolchain.md`) with the game's Box2D. The game's side is the Box2DFlash 2.1a
source with the game's two changes applied, which the comparison above showed to be the code in the game.
Nothing is run; both sides are read as text. Result in `reports/box2dweb/box2dweb-vs-game.md`:

- 781 of 786 method bodies are the same code, statement by statement and with the same grouping of
  operations (711 of them with every bracket as written). No difference in classes, methods, parameters and
  default values. 80 of 81 number constants are the same.
- Four edits to `box2d.js` make the rest the same: the game's two changes, one method where the library is
  not the 2.1a code (`b2DynamicTree.RayCast`), and one constant that is NaN in the library because it is
  worked out before the constant it reads is set (`b2_polygonRadius`, which nothing reads). The edits are
  in `tools/box2dweb_differences.json`; the tool applies them to a copy and compares again.
- The library gives 45 fields of type int, uint or Boolean no starting value where the game starts them at
  0 or false. Four counters are never set and are NaN in the library. For the others the comparison cannot
  tell whether they are set before they are first read.
- `b2DebugDraw` is replaced in the library (HTML canvas) and not compared; `b2OBB` is missing and unused.

What the converter that made `box2d.js` does, and the tool undoes before comparing: `this.` in front of
fields, no types, starting values of fields in a function of their own, default values of parameters as
`if (p === undefined) p = value;`, `var x = 0;` for number variables declared without a value, `parseInt`
where a value goes into an int, `(x instanceof T ? x : null)` for `x as T`, `this.__super.f.call(this, ...)`
for `super.f(...)`, an index loop for `for each`, and a pair of brackets around every negative value.

The tool tests itself with 12 planted faults in a copy of `box2d.js`; all are reported.

## The TypeScript descriptions (@types/box2d) against the library and the game

Also for PLAN.md 4.6. `tools/box2d_types_compare.py` reads `index.d.ts` of `@types/box2d` 0.0.39
(`.tools/types-box2d/`), a hand-written description of the classes of box2dweb, and compares it with
`box2d.js`, with the Box2DFlash 2.1a source, and with the uses of Box2D in the game's own decompiled code.
Nothing is run. Result in `reports/box2d-types/box2d-types.md`:

- The game's own code uses 124 different members of 23 Box2D classes in 668 places that the tool could
  follow. All are described, all are in the library, and every call hands over a number of values the
  descriptions allow. The seven game classes built on a Box2D class fit as well.
- The descriptions are not exact elsewhere: 10 things described that the library does not have or never
  sets, 2 methods with a parameter missing, 4 fields with a wrong type, 17 types narrower or looser than
  the game's, 11 public members and 23 internal classes not described. The game's own code uses none of
  the wrong ones.
- `b2DebugDraw`, which the library replaces: the replacement has all 28 public members of the game's
  version with the same number of parameters, and one helper more. What its methods do was not compared.

How a use is found: a chain such as `body.GetWorld().GetGravity()` is followed from a variable, parameter
or field whose type is written in the code, through the types of fields and results. A chain stops at a
value without a written type or at a class of the Flash player. To check the following itself the tool
counts names that only Box2D classes have: 418 places, 391 followed. The 27 others are `a`, `b`, `c`,
`parent` and `w` in files that name no Box2D class with such a member. For 33 names that game classes
share with Box2D (`x`, `y`, `length` and others) 1,197 places were not followed and are not checked.
14 game files that the tool's reader cannot read were searched as text; none names a Box2D class.

The tool tests itself with 8 planted faults in a copy of `index.d.ts`; all are reported.

## Notes on the decompiler's command line

These correct or add to Appendix A of `PLAN.md`:

- **`-select all:1` crashes** this build with a `NullPointerException` (exit code 1). Selecting frames works
  with explicit ids: `-select 12:1,17:1`.
- **`-config` ignores keys that hold a number**, without saying so. It confirms boolean and text keys with
  `Config <key> set to <value>` and stays silent for the others. Timeouts therefore go through their own
  options (`-timeout`, `-exportFileTimeout`, `-exportTimeout`), and the script reads all settings back with
  `-listconfigs` instead of trusting what it set.
- **`-swf2xml` takes the SWF first, the output file second.**
- **Parallel decompiling is switched off** (`parallelSpeedUp=false`). It gave the same files in a trial and
  saved 5 seconds on the main SWF; one thread is the simpler thing to rely on.
- The decompiler unpacks helper libraries (jansi, JNA) into Java's temp folder. The script points that folder
  at `.tools/jpexs/tmp`, so nothing lands in the user profile. Its settings and log stay under
  `.tools/jpexs/home` (`APPDATA` is set for the process); the log stayed empty in all runs.

## The second reader

`tools/swfread.py` reads SWF containers, tags, linkage, sounds, fonts and the complete ActionScript bytecode
(constant pool, classes, scripts, method bodies), disassembles every instruction and follows the operand
stack. It was written apart from `tools/swf_inventory.py` and shares no code with it or with the decompiler.
It is used only for checking; the port reads `extracted/`.
