# Asset pipeline (Phase 3)

The pipeline turns the decompiler's output in `extracted/` into the files the web game loads, in
`game/public/assets/`. It is a set of scripts in `tools/`. It only reads `extracted/` and `original/`, and only
writes `game/public/assets/` and `reports/assets/`. Running it twice gives byte-identical output.

This note is the contract between the pipeline and the runtime (Phase 4). It grows with each step.

## What is in the SWFs (survey, 3 December 2026)

`tools/asset_survey.py` sorts every `DefineShape` of the 16 SWFs (1,151 shapes) by how it uses bitmaps:

| Class | Shapes | What it is | How it is shipped |
|---|---:|---|---|
| bitmap-exact | 944 | One clipped bitmap fill, no lines, the path is one axis-aligned rectangle equal to the bitmap at 1:1 | The bitmap, as an atlas frame, placed by the fill's matrix |
| bitmap-sub | 12 | The same, but the rectangle is 1 px narrower than the bitmap (177 of 178 px: the ten HUD weapon bars and two like them) | The bitmap, cropped to the rectangle |
| bitmap-transformed | 23 | One clipped bitmap fill whose matrix rotates or flips by a multiple of 90° (21), or stretches (2: main SWF shapes 33 and 35) | The bitmap, placed by the fill's matrix |
| bitmap-repeat | 9 | A repeating (tiled) bitmap fill | Rasterised |
| bitmap-mixed | 66 | A bitmap fill plus solid or gradient fills, curves, or a non-rectangular path | Rasterised |
| vector | 97 | No bitmap fill | Rasterised |

Other facts the pipeline relies on:

- **Bitmaps:** 1,068, all exported by the decompiler as 8-bit RGBA PNG without interlacing. That is the only
  kind `tools/pngio.py` reads; anything else is an error. Tags: `DefineBitsJPEG3` 1,033, `DefineBits` 28 (with
  `JPEGTables`), `DefineBitsLossless2` 6, `DefineBitsJPEG2` 1.
- **Smoothing:** 1,049 bitmap fills in use are clipped and not smoothed (0x43); 10 are repeating and not smoothed
  (0x42); 3 are clipped and smoothed (0x41). The flag is carried per textured quad.
- **Timelines:**
  - `PlaceObject2`/`PlaceObject3` use character, move, matrix, colour transform, name, ratio, clip depth, blend
    mode and filter list. Nothing else: no class names, clip actions, cache-as-bitmap or visibility flags.
  - Filters: only Glow (77 places).
  - Blend modes: overlay (13) 25 places, screen (4) 7, multiply (3) 3, add (8) 1.
  - Ratio: on 35 sprite placements (no visible effect) and in 196 moves that animate the 2 morph shapes.
  - 5 frame labels.
  - 37 `SoundStreamHead2` tags without stream data (ignored, as in Phase 1).
- **Frame rates:** the main SWF runs at 60 fps. The asset SWFs declare 24, 58 or 15, but a loaded SWF's timelines
  run at the stage's rate, so the runtime ignores their rate. It is recorded only.
- **Twelve background slices** (`assets.BgSlice01` to `12`, 610×600) are `BitmapData` classes. They stay separate
  images, as PLAN.md 4.4 says. Everything else goes into atlas pages.

## Running it

```
python -I -u tools/assets_pipeline.py build     # convert, rasterise, pack into game/public
python -I -u tools/assets_pipeline.py check     # run it again elsewhere and compare every file
```

| Step | Script | Writes |
|---|---|---|
| Convert | `tools/asset_convert.py` | `build/assets/convert/<swf>.json`: characters, timelines, which bitmaps and rasters are needed |
| Rasterise | `tools/asset_raster.py` and `tools/asset_raster.mjs` | `build/assets/raster/<swf>/<key>.png`, `rasters.json` |
| Pack and write | `tools/asset_build.py` | `game/public/...` (below) |
| Check | `tools/asset_check.py` | nothing; exits 1 on any difference (below) |

`build/` is intermediate and git-ignored. Shared helpers:
- `tools/swfxml.py`: reading the XML;
- `tools/pngio.py`: PNG reading and writing (no image library is installed);
- `tools/mediainfo.py`: MP3 frame headers and TrueType character maps.

`tools/asset_survey.py` is the survey above.

**Repeatable:** `check` on 3 December 2026 gave 135 of 135 files identical, rasters included.

## Output

The game loads asset SWFs by URL (`waves.json` lists `assets/boss.swf`, `assets/weapons/bazooka.swf`, ...). Each SWF
becomes a folder at its URL without `.swf`, below `game/public/`: `roborampage_original/`, `assets/boss/`,
`assets/weapons/bazooka/` and so on. In each folder:

- `<name>.json`: the SWF's characters, textures and symbols (format below).
- `atlas-<n>.png`: atlas pages (lossless RGBA, straight alpha).
- `image-<id>.png`: bitmaps kept as separate images (the twelve background slices), copied byte for byte.
- `sound-<id>.mp3`, `font-<id>.ttf`: sounds and fonts, copied byte for byte from `extracted/`.

Plus, in `game/public/`:
- `assets/waves.json`, copied from `original/`, at the URL the game asks for;
- `assets-manifest.json`: linkage name → SWF URL, character id, kind;
- `assets-SHA256SUMS`: every file written.

### The check

`tools/asset_check.py` compares the output with sources the build did not read:

- `assets-manifest.json` must equal the 16 symbol tables the decompiler exported on their own
  (`extracted/**/assets/symbolClass/symbols.csv`), name for name and id for id. On 3 December 2026: 234 linkage
  names (sprite 131, sound 80, bitmap 22, font 1), equal to the 234 rows of the symbol tables.
- Every manifest entry is a character of that kind in its SWF's JSON.
- Every page, image, sound and font file named exists; every texture a character uses is packed and inside its
  page.
- `assets-SHA256SUMS` lists exactly the files on disk, with their hashes.

### Atlas pages

- MaxRects packing, best short side fit, largest texture first.
- Each texture has 2 px of padding filled with its own edge pixels. Linear sampling at an edge then sees the
  edge colour, which is also what Flash's clipped bitmap fill shows outside the bitmap.
- A SWF whose textures fit on one page gets the smallest page that holds them: sizes in steps of 128 px, sides at
  most 1:2. Otherwise pages are 2048×2048.
- Result: the main SWF has 3 pages; every asset SWF has 1; `audio` has none. Pages are 62–91 % full.

### Rasterising

- **Vector shapes, mixed and tiled bitmap shapes, and static texts** are drawn from the decompiler's SVG by the
  test browser (Chromium headless shell), as an image: script never runs, and every network request is refused.
- **Scale:** each one is drawn at the largest scale the timelines draw it at, rounded up to a quarter, at least 1.
  Up to 1 % over a quarter step rounds down.
  - "Largest scale" is the largest singular value of the placement matrices along every path from a linked
    symbol or a main timeline.
  - Scaling done by code is not visible here. The parity test and Phase 5 show whether any shape needs more.
  - Result: 276 rasters at 1×, 11 at 1.25–1.5×, 103 at 2.25–2.75×. The HUD bars are drawn at 2.08× and
    rasterised at 2.25×.
- **Morph shapes:** the decompiler's morph SVG animates its paths and colours from start to end. For each ratio
  the timelines use (99 for each of the two morphs, the HUD bars), a static SVG is written with every animated
  value interpolated at ratio / 65535. Start and end paths must have the same commands. That is Flash's
  interpolation: linear, edge by edge.
- Each raster is checked for its size and for not being empty.

### Character 0

Character 0 is the SWF's own main timeline. The document classes (`Main`, `robome_fla.MainTimeline`) are linked to
it.

### `<swf>.json`, format 1

```
{
  "format": 1, "swf": "boss", "frameRate": 24,
  "pages": ["atlas-0.png", ...],
  "textures": { "<key>": [page, x, y, w, h] },        // a frame inside a page, without its padding
  "images":   { "<key>": "image-281.png" },          // textures that are separate files
  "chars": { "<id>": <character>, ... },
  "symbols": { "<class name>": <id>, ... }             // SymbolClass; ExportAssets names under "exports"
}
```

Characters, by `"t"`:

- `"shape"` (also static text and the start of a morph): `{"t": "shape", "bounds": [x0, y0, x1, y1],
  "q": [<quad>, ...]}`. A quad is `{"tex": key, "m": [a, b, c, d, tx, ty], "smooth": bool, "crop": [x, y, w, h]?}`:
  the texture's pixel (u, v) goes to the shape's point `(a·u + c·v + tx, b·u + d·v + ty)`, in pixels. `crop` is a
  part of the texture, in texture pixels; `m` still maps the uncropped texture's pixels. Rasterised shapes have one quad with `m = [1/s, 0, 0, 1/s, x0, y0]`, where
  `s` is the scale they were rasterised at, and `smooth: true`.
- `"bitmap"`: a `BitmapData` class. `{"t": "bitmap", "tex": key, "w": w, "h": h}`. `tex` is `null` for a
  bitmap that no class links and that is drawn only inside rasterised shapes: it has no texture of its own.
- `"sprite"`: `{"t": "sprite", "frames": [[<op>, ...], ...], "labels": {name: frame index}, "stop"?: [frame
  index, ...]}`, frames counted from 0. `stop` lists the frames whose frame script calls `stop()` (see Frame
  scripts). An op is the change one tag makes, in tag order:
  - `{"place": depth, "char"?: id, "move"?: true, "m"?: [a, b, c, d, tx, ty], "cx"?: [rm, gm, bm, am, ra, ga, ba,
    aa], "name"?: s, "clip"?: depth, "ratio"?: n, "blend"?: n, "filters"?: [<glow>]}`. Multipliers are 1.0 for
    256/256; adds are −255…255. Missing keys mean "unchanged" on a move and "default" on a new placement, as in
    the SWF.
  - `{"remove": depth}`.
  - A glow is `{"type": "glow", "color": [r, g, b, a], "blurX", "blurY", "strength", "passes", "inner", "knockout"}`.
- `"morph"`: `{"t": "morph", "startBounds": [...], "endBounds": [...], "ratios": {"<ratio>": [<quad>, ...]}}`. One
  rasterised quad list for each ratio the timelines place it at (see Rasterising). A ratio not in the list is
  an error in the runtime, not something to interpolate.
- `"button"`: `{"t": "button", "trackAsMenu": bool, "records": [{"states": ["up", "over", "down", "hit"],
  "depth", "char", "m", "cx"?, "blend"?, "filters"?}, ...]}`. Records keep their order from the SWF.
- `"edittext"`: a dynamic text field. `{"t": "edittext", "bounds", "font"?: id, "size"?: px, "color"?: [r, g, b,
  a], "align"?: 0 left / 1 right / 2 centre / 3 justify, "leftMargin"?, "rightMargin"?, "indent"?, "leading"?,
  "maxLength"?, "text"?: initial text (HTML when `html`), "variable"?, and the flags `html`, `multiline`,
  `wordWrap`, `readOnly`, `noSelect`, `useOutlines`, `border`, `autoSize`, `password`, `wasStatic`}`. Lengths in
  pixels.
- `"font"`: `{"t": "font", "name", "fullName"?, "bold", "italic", "glyphs": n, "chars": "<the characters it has>",
  "ascent"?, "descent"?, "leading"? (fractions of the em), "file"?: "font-<id>.ttf"}`. A font without glyphs
  (`_sans`, the field in the main SWF's character 100) is a device font: it has no file.
- `"sound"`: `{"t": "sound", "file": "sound-<id>.mp3", "rate", "channels", "seek", "samples", "total",
  "gapless"?: [start, end]}`. See Sounds below.

### Frame scripts

Flash compiles a symbol's timeline code into its linked class as `addFrameScript(frame, method)`. The converter
reads these from the decompiled classes with fixed patterns, and accepts only a method body of `stop();` or
nothing; anything else stops the run.

- 10 classes have one: 9 call `stop()` on their sprite's last frame (`BossFireNozzle`, `BossFlameBullet`,
  `PoopEnemiesAttack`, `PoopEnemiesRetracting`, `Bazooka_1_AFireNozzle`, `FlamethrowerBulletLevel1` to `4`).
  They are written as `"stop"` on the sprite.
- `robome_fla.MainTimeline` (character 0 of `robome`) has an empty frame 1 script: nothing is written.
- The main SWF has none. Its classes drive their clips from code (`gotoAndStop`, `play`), which is Phase 4.

### Sounds

An MP3 `DefineSound` stores the MP3 frames, a sample count, and before the frames 2 bytes of *SeekSamples*. The
decompiler's MP3 is the frames without those 2 bytes; the pipeline checks that byte for byte.

- `total`: the samples all the frames decode to (frames × 576 or 1152), counted from the frame headers.
- Flash plays `samples` samples starting `seek` samples into those `total`. 78 sounds have a seek of 1,669 to
  1,673 (the encoder's delay) and 143 to 1,271 samples of padding after the end.
- `gapless`: only the 2 MP3s that carry a LAME header (`TitleTheme` and `RoboMeFootsteps03`, both with seek 0).
  A decoder that reads the header drops `start` samples at the beginning and `end` at the end. Flash does not
  (seek 0, samples = total), so in the original these two loop with about 75 ms of silence; the port keeps that.
- **Measured, 3 December 2026:** headless Chromium 159 (`decodeAudioData` at each sound's own rate) and ffmpeg 9.1
  decode all 80 to the same length and the same first loud sample: `total` for 78, `total − start − end` for the
  two with a header. Firefox and Safari are not measured.
- **Loops:** the MP3 files are shipped unchanged and no trimmed copies are made. The runtime decodes a sound,
  takes `samples` samples from `seek` (less `start` if the decoded length shows the header was applied), and
  loops that buffer, which Web Audio does without a gap. This replaces the trimmed loop files PLAN.md 4.5
  planned: same samples, but no 6 to 12 MB of lossless audio per theme and no second lossy encoding. A
  decoded length that is neither `total` nor `total − start − end` is an error.
- Which sounds loop, their volumes and their pools are game code (`ScrapAttackAudio`), ported in Phase 4.

### Fonts

The fonts are the decompiler's TTFs, unchanged. The pipeline checks that each one maps every character in its
SWF code table (`chars`). Static texts do not use them: those are rasterised. The 11 dynamic fields do.

## Parity test

`tools/asset_parity.mjs` plays every frame of every sprite with the game's timeline player and compares it with
the decompiler's render of that frame (`extracted/<swf>/frames/`, Phase 1). It runs in the test browser (headless
Chromium, software WebGL); the script hands the browser every file, and no request leaves the PC.

```
python -I -u tools/assets_pipeline.py build
node game/node_modules/vite/bin/vite.js build --config game/vite.parity.config.ts
node tools/asset_parity.mjs [swf url ...]
```

- **What it runs:** the timeline player the game uses, on PixiJS 8.23.0: `game/src/runtime/timeline/library.ts`,
  `game/src/flash/display/` (`MovieClip.ts` and the display objects) and `game/src/runtime/render/effects.ts`
  (moved there from `runtime/timeline/` in Phase 4). The page is `game/tests/parity/`.
- **Score** of a frame: the mean per-pixel difference, premultiplied, 0–255, over the pixels either image
  covers. The decompiler crops each render to the sprite's bounds over its timeline, so the offset is searched
  once per sprite (within 3 px of the content centres). A sprite's score is the mean over its frames.
- **Output:** `reports/assets/parity/` (not committed: it is regenerated): `parity.json` with every frame's score,
  `index.html` with the 60 worst sprites (the decompiler's image, ours, and the difference), `worst/*.png`.
- **Frame scripts are off** for the comparison, because the decompiler's renders do not run them. They are
  checked on their own: each of the 9 clips with `stop()`, played past its end, must stay on its last frame.
- **Self-test** in the page: premultiplied read-back, and screen, multiply and overlay over a grey backdrop,
  nested in containers and over a filtered backdrop, with the values worked out by hand.
- **Diagnostics** (environment variables of the script): `PARITY_IDS` (sprite ids), `PARITY_OFF` (any of `cx`,
  `glow`, `blend`, `mask`), `PARITY_PROBE` (one image per layer of a sprite's first frame), `PARITY_OUT`.

The decompiler's renders are a reference, not the truth: they are not Flash. Where the two disagree, the
projector captures (`reference/projector/`) decide.

### Result, 3 December 2026

258 sprites, 4,700 frames, no errors. Self-test and all 9 `stop()` checks pass. The browser logged two console
messages, both the GL driver's "GPU stall due to ReadPixels" performance note, which comes from the test reading
pixels back.

| Score (mean over frames) | Sprites |
|---|---:|
| 0 to 1 | 171 |
| 1 to 2 | 12 |
| 2 to 5 | 11 |
| 5 to 15 | 29 |
| over 15 | 35 |

183 of 258 score 2 or less; most of them score under 0.1, which is the same image. The 75 above 2 fall into
four groups. Each sprite was sorted into a group by what it contains; about 20 were also looked at by eye, among
them the worst of each group.

1. **Dynamic text (18 sprites, the worst ones: HUD, weapon panels, loading and menu screens).** Text fields are
   drawn by the text field of Phase 4; here they are empty, and the decompiler draws their initial text. Most of
   these are also set by game code at run time (fill level, colours, which frame the weapon background shows), so
   drawn alone they cannot match. One case where the decompiler is the wrong one: the weapon panel (sprite 232),
   which the projector capture shows as a full bright bar, as ours draws it, and the decompiler draws with a
   black band. These are compared in the game, against the projector, in Phase 5.
2. **Glow edges (16 sprites with glows and no text, up to 43: `PausedOverlay`, instruction panels, menu
   buttons).** Same layout and colours; the glow's soft edge differs. Our glow is a box blur repeated `passes`
   times, as Flash describes it; the decompiler's is its own.
3. **Bitmaps drawn without smoothing, scaled, rotated or at fractional positions (most of the rest, up to 54:
   bazooka aim, boss debris, junk cars, the crazygun).** The same pixels, picked differently: a grid of 1 px
   differences, or a piece shifted by 1 px. Two global rules were tried and dropped: snapping every sprite to
   whole pixels (fixed some, broke others: `junkMotocross` 0.6 → 18.8) and moving everything by ±0.01 px (no
   change). Which convention Flash uses is checked against the projector in Phase 5.
4. **Rasterised vector art and static text (a few, up to 26: the credits title, planet textures).** Our rasters
   come from Chromium's SVG drawing, the decompiler's from its own; edges are antialiased differently.

Three player bugs were found by the test and fixed:

- **Atlas pages were uploaded unpremultiplied** while PixiJS treats them as premultiplied, which drew coloured
  fringes at every soft edge. WebGL ignores its premultiply flag for an `ImageBitmap`, so the pages are now
  premultiplied when decoded. Boss: 44 of 45 sprites above 15 before, 38 of 45 at 2 or less after.
- **A clip's blend mode did not reach the shapes inside it.** The player set `normal` on every object without a
  blend mode, and in PixiJS only `inherit` takes the parent's mode. The HUD bars' flame layer (screen) was drawn
  as an opaque block. Weapon bar 228: 92 → 27 (what is left is its text).
- **PixiJS's overlay ignores the backdrop's alpha**, so over transparent pixels (a sprite drawn on its own, a
  render texture) it turned dark. Replaced by the W3C formula; over an opaque backdrop nothing changes.

Known and left for Phase 4: PixiJS's built-in multiply has the same backdrop-alpha gap (over transparent pixels
it draws nothing). It is native GL blending, so the fix is a blend filter like the overlay one. The game uses
multiply in 3 places (loading and menu screens).

## Rules

- **Stop, don't guess.** A tag, flag, fill or filter that is not in the list above stops the run with the SWF,
  the character and what was unexpected. A new case gets a rule here before the pipeline accepts it.
- **Bitmap quads must cover their rectangle exactly.** For the three bitmap classes, the shape's rectangle must
  equal the bitmap's bounds under the fill matrix (or lie inside them, for `crop`). Otherwise the shape is an
  error, not a quad.
- **Generated output only.** Nothing in `game/public/assets/` is edited by hand.
