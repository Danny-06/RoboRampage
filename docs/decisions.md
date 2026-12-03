# Decisions

## D1. Stack: TypeScript, Vite, PixiJS 8 (WebGL), and a Flash-compatibility layer written for this game

Status: **decided 3 December 2026**: proposed after the Phase 2 spike and confirmed by the owner at the Phase 2 gate.

The spike found nothing that needs the fallback (OpenFL's npm package, PLAN.md 4.1). The plan of section 4.1
stands as written. The things below are what the spike adds to it; each one changes Phase 3 or 4 work.

### What the spike did

Throwaway code in `spike/`. It ran in the project's test browser: headless Chromium, software WebGL (SwiftShader).
PixiJS 8.23.0 is in `.tools/pixi/` (`docs/toolchain.md`). Every file came from the PC; no request left it.

1. `spike/tools/timeline_json.py` turns the decompiler's XML dump of a SWF into a timeline JSON. It records shapes
   and texts as the decompiler's SVG files, and each frame's place and remove tags.
2. `spike/web/player.js` plays that JSON on PixiJS. It keeps Flash's display list:
   - instances by depth, moved, replaced and removed by the tags;
   - nested clips advancing one frame per tick;
   - masks (`clipDepth`), blend modes and colour transforms;
   - a Flash-style glow filter.
3. `spike/tools/compare.mjs` plays every frame of every sprite and compares it with the decompiler's frame render
   of Phase 1. The score is the mean per-pixel difference, premultiplied, 0–255, over the pixels either image
   covers. Images of the worst frame of each sprite are written to `spike/out/compare-*/worst/`.
4. `spike/web/bitmap.html` (run by `spike/tools/bitmap.mjs`) prototypes the two riskiest `BitmapData` users. It
   checks each against a Canvas 2D version of the same Flash steps.

### Results

**boss.swf**, the heaviest timeline: 45 sprites, 1,133 frames.

- 42 sprites score 2 or less, and 1,044 of 1,133 frames score 5 or less. The average over all sprites is 1.0.
- 44 of 45 frame sizes equal the decompiler's exactly. These sizes are the content bounds over the whole
  timeline, so they confirm the nested-clip timing as well.
- The three sprites above 2 (67: 16.1, 143: 14.3, 76: 2.6) look the same by eye. The difference is the sampling
  of rotated bitmaps at sub-pixel positions.

**Main SWF** (all 75 sprites, 1,156 frames: menus, HUD, screens).

- 30 sprites score 2 or less, 5 score 2–5, 18 score 5–15 and 22 score above 15.
- The main menu's animated robot (`robome`, 83 frames) scores 0.05; the credits screen 0.5.
- The main menu screen scores 12.1 and matches by eye. Its differences are in the glows (title, award badge,
  buttons) and in one thruster flame.
- The sprites above 15 fall into three groups:
  - **Glows** (text and button labels, 17 to 32): same layout and letters, a different glow edge. This
    prototype's glow is a single-pass box blur, capped at 40 px.
  - **Sprites made to sit on top of the game** (`PausedOverlay`, the HUD): an overlay blend over an empty
    backdrop has no meaningful reference when the sprite is rendered alone.
  - **Not explained in the time box:**
    - the HUD weapon bars (sprite 228 and nine like it): the decompiler's image is twice the content width;
    - `LoadingScreen`: the decompiler's render is darker and has no robot, ours has the robot and no tint.
    - Settle both against Ruffle, which drew the loading screen live in the reference run, or against your
      projector.

**BitmapData.**

- **Terrain** (`TerrainRenderer.draw`): the jittered polygon (1,639 points for 1,200 px), the repeating
  non-smoothed bitmap fill and the 2 px round outline. PixiJS `Graphics` with a global-space texture fill
  matches the Canvas 2D version to 0.32. Rebuilding and drawing the polygon costs 4.3 ms of CPU each time. The
  game redraws only when the ground changes.
- **Debris** (`Rasterizer.rasterize`, `TerrainSpriteCtrl.addDebris`, `Rasterizer.blit`): 60 debris pieces are
  rasterised rotated, darkened and merged into the growing layer. Done with render textures, this matches the
  Canvas 2D version to 2.2, and the layer ends at the same size and position (605×424 at 128,395). Each piece
  costs 9.5 ms in software WebGL against 2.9 ms in Canvas 2D, mostly from making new render textures.

**Speed.** All timings come from software WebGL. They show relative costs only; the first real-browser numbers
come in Phase 5.

### What the spike adds to the plan

1. **Bitmap fills keep their smoothing flag.**
   - Across the 16 SWFs, 2,043 bitmap fill styles are marked not smoothed (types 0x42 and 0x43) and 6 are
     smoothed (0x41). The counts include the placeholder fill that every bitmap shape carries. Drawing the
     non-smoothed fills with nearest-neighbour sampling cut the boss difference from 3.1 to 1.0.
   - The asset pipeline (Phase 3) records the flag per fill, and the player sets the texture's sampling from it.
2. **Vector shapes need a higher rasterisation resolution than 1×.**
   - Shapes that are scaled up on the timeline turn blocky, for example the pause screen's play arrow at 2.6×.
   - The pipeline rasterises each vector shape at the largest scale it is drawn at, with linear sampling. This
     covers only the 155 small vector pieces, not the bitmaps.
3. **The PixiJS add-on `unsafe-eval` is required.**
   - Without it PixiJS builds code with `new Function`, which a Content-Security-Policy without `unsafe-eval`
     blocks.
   - Despite its name, the add-on is the variant that *avoids* eval. The port ships a strict CSP and loads it.
4. **Overlay and the other advanced blend modes need extra set-up.**
   - They need the `advanced-blend-modes` add-on and `useBackBuffer: true` on the WebGL renderer.
   - Without them PixiJS drops the blend with only a console warning.
   - The main SWF places overlay 130 times. The renderer set-up in Phase 4 includes both, and a unit test checks
     one overlay pixel. The spike's own check is in `compare.html`: backdrop 192, top layer 64, result 160.
5. **The glow filter is our own code.**
   - PixiJS has no glow filter. The spike's filter reproduces Flash's options (colour, strength, inner, knockout).
   - Phase 4 makes it a two-pass box blur, honours `quality` and drops the 40 px cap. Then its edge is
     compared with the frame renders.
6. **PixiJS returns render-texture pixels premultiplied.** Every pixel comparison in the tests has to take this
   into account. The spike's first numbers were wrong because of it; `selfTest` in `compare.html` now checks it.
7. **The debris layer pools its render textures** instead of creating one for each debris piece. Phase 5 measures
   this on a real GPU. If it is still slow, the debris layer can be drawn with Canvas 2D and uploaded as one
   texture, which is what the reference implementation in `bitmap.html` does.

### What the spike did not test

- Dynamic text fields (11). The extracted TTF fonts would be loaded with `FontFace` and drawn with PixiJS `Text`.
  Low risk, but not shown.
- Button over and down states (only the up state was drawn), and the 2 morph shapes (drawn at their start
  shape).
- Frame scripts (`stop()` at the last frame of 4 boss clips; the spike loops them).
- Sound, input, and performance on a real GPU.
- WebGPU: the spike used WebGL only.

## D2. The Flash display list is our own tree; each object owns a PixiJS container

- **Made:** 3 December 2026, Phase 4, inside D1 (an implementation choice, not a change of plan).
- **What:** `game/src/flash/display/` keeps Flash's display list itself: the child list, depths, names, events,
  bounds and hit tests are ours, and each display object owns a PixiJS `Container` (`view`) that only draws. The
  views are re-ordered to match the child list; masks, clip depths, filters, blend modes and colour transforms
  are set on the views (`game/src/runtime/render/effects.ts`).
- **Why:** Flash's rules (twips for `x` and `y`, rotation and scale read back from the matrix, `getBounds`,
  event phases, `clipDepth` masks, hit tests by bounds) can be written and unit-tested without a renderer, and
  the game code never sees PixiJS. Subclassing PixiJS's own classes would have mixed its rules with Flash's.
- **Cost:** two trees to keep in step (one place does it: `DisplayObjectContainer._syncViews`), and a little
  more memory per object.
