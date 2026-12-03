# original/

The game exactly as it was distributed. Nothing here is ever edited. Every file except this note is listed
with its SHA-256 in `SHA256SUMS` and marked read-only.

| Part | Came from | What it is |
|---|---|---|
| `site/` | `Robo Rampage.zip`, sha256 `3dc0240f59f47dd70a63e54b82ebe665b0b7cf840e7ad9c3eb307ea13c34b0fa` | All 32 SWFs, in the folder layout the portal served them from. The game is `site/games/robo-rampage/es/roborampage_original.swf` with its `assets/` folder |
| `site/games/robo-rampage/es/assets/waves.json` | `robo-rampage_.zip`, sha256 `e86d401def69d3056ad81b1cf2b46037a9dc5cf3bcccfd8e7644cadb288b1449`, member `assets/waves.json` | The wave and asset list the game loads at start. Placed next to the asset SWFs, at the relative path the code asks for (`assets/waves.json`) |
| `archive-item/00_A.png`, `archive-item/00_B.png` | `robo-rampage_.zip` | Cover art and one 600x600 gameplay screenshot. The names end in `.png` but the data is JPEG |
| `extras/RoboRampageWallpapers.zip` | Was in the project folder since 2 December 2026 | Seven 1920x1080 wallpapers dated December 2010. Same file name as the pack the game's "download wallpapers" button links to |

The 16 game SWFs in the second zip are byte-identical to those in the first, so one set is kept.

Built by `tools/import_originals.py import`, which refuses any archive other than the two above. To check
that nothing has changed since (run from the project folder):

    python -I -u tools/import_originals.py verify .

The read-only mark is a convenience on this PC only (Git does not store it). The checksums are the real
protection.
