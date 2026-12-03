# Phase 2 spike (throwaway)

Throwaway code that answered whether PixiJS 8 can play the game's timelines and do its `BitmapData` drawing.
Results and what they change in the plan are in `docs/decisions.md`. Nothing here becomes part of `game/`.

Needs PixiJS 8.23.0 unpacked in `.tools/pixi/8.23.0/` (`docs/toolchain.md`) and `game/node_modules` (for Playwright).
Run from the project folder:

```powershell
python -I -u spike/tools/timeline_json.py extracted/assets/boss spike/out/boss.json
python -I -u spike/tools/timeline_json.py extracted/roborampage_original spike/out/main.json
$env:SPIKE_SCALE = "nearest"; node spike/tools/compare.mjs spike/out/boss.json extracted/assets/boss spike/out/compare-boss
$env:SPIKE_SCALE = "nearest"; node spike/tools/compare.mjs spike/out/main.json extracted/roborampage_original spike/out/compare-main
node spike/tools/bitmap.mjs
```

Options of `compare.mjs`, as environment variables:

- `SPIKE_SCALE`: `nearest` or `linear` sampling.
- `SPIKE_RESOLUTION`: the resolution SVGs are rasterised at.
- `SPIKE_TIME`: sprite ids to time.
- `SPIKE_DEBUG`: JSON such as `{"noMask":true}`, also `noCx`, `noBlend`, `noFilters`.

You can list sprite ids after the folder to compare only those.

`spike/out/` holds generated output and is not committed.
