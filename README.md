# Robo Rampage for the web

A hand port of the 2010 Flash game **Robo Rampage** to TypeScript, so it plays in a browser without the Flash
plugin. The code is a new TypeScript code base translated class by class from the decompiled ActionScript 3, and
the art and sound are converted from the original SWF files. The goal is a game that plays like the Flash build
(v1.0.9). Every intended difference is listed in [`docs/deviations.md`](docs/deviations.md).

**Play it in the browser: <https://danny-06.github.io/RoboRampage/>** (built from this repository by
[`.github/workflows/pages.yml`](.github/workflows/pages.yml) on every push).

> **Rights.** Robo Rampage, its art, sound and code belong to their owners (the game was published by Miniclip).
> The game was made for the Flash plugin, which no browser runs any more. This repository exists to preserve it:
> it holds the original game files (`original/`), what was extracted and decompiled from them (`extracted/`),
> and the art and sound converted from them, so the game can be studied and played again. It is a
> non-commercial preservation project, not affiliated with or endorsed by Miniclip. If you hold rights to the
> game and want something changed or removed, please open an issue.

## Status

The game is playable from the menu to game over: every enemy, weapon and wave is ported, and the menu, credits,
high scores and game over work. Every ported class has been read again beside the original (the review pass, Phase 6
of [`PLAN.md`](PLAN.md)); the record is in [`docs/port-map.csv`](docs/port-map.csv) (the `status` column).

| Phase | What | State |
|---|---|---|
| 0–4 | Setup, extraction, decisions, asset pipeline, runtime | Done |
| 5 | First playable build | Done: the feel matches the original |
| 6 | Port the rest | Done: all classes ported and reviewed |
| 7 | Screens and portal stand-ins | Every item done: local high scores, awards, settings and cheats, the menus' checks |
| 8–9 | Parity QA, packaging | Not started |

## Quick start

You need Node.js 22 (22.12 or later), 24 or 26 (the project uses 24), and Windows PowerShell. The project keeps
its tools, caches and test browser in `.tools/` (git-ignored), never in your user folders.

**Once, after cloning:** PixiJS is not an npm dependency yet. The game builds against a copy of PixiJS 8.23.0 in
`.tools/pixi/8.23.0/` ([`docs/toolchain.md`](docs/toolchain.md)). From the project root:

```powershell
New-Item -ItemType Directory -Force .tools\downloads\pixi.js-8.23.0, .tools\pixi\8.23.0 | Out-Null
curl.exe -L -o .tools\downloads\pixi.js-8.23.0\pixi.js-8.23.0.tgz https://registry.npmjs.org/pixi.js/-/pixi.js-8.23.0.tgz
(Get-FileHash .tools\downloads\pixi.js-8.23.0\pixi.js-8.23.0.tgz).Hash  # must be E0F016F60872F81449940B00BD359017C4DE1A7071CDC2A6272325D9AA48689A
tar -xf .tools\downloads\pixi.js-8.23.0\pixi.js-8.23.0.tgz -C .tools\pixi\8.23.0
```

Then:

```powershell
cd game
$env:npm_config_cache = "$PWD\..\.tools\npm-cache"
npm ci --ignore-scripts
npm run dev
```

Then open:

- `http://127.0.0.1:5317/`: the game, as players see it.
- `http://127.0.0.1:5317/test-level.html`: the **test level**, the game beside a debug panel. It can spawn any
  enemy or pick-up, switch on god mode and other cheats, show the physics shapes and enemy health, step frames,
  and more ([`docs/test-level.md`](docs/test-level.md)). The game page's menu links to it (DEBUG LEVEL).

The address is fixed (port 5317; `npm run preview` serves the build on 5318), because the smoke tests rely on it.

To build the static site into `game/dist/` (what GitHub Pages serves):

```powershell
npm run build
```

## Controls

| Action | Keys |
|---|---|
| Move | Arrow keys, or A and D, or numpad 4 and 6 |
| Jump; hold while falling to fly with the jetpack | Up, W or numpad 8 |
| Duck | Down, S or numpad 2 |
| Aim and shoot | Mouse, left button |
| Change weapon | Mouse wheel, Q and E, or Delete and Page Down |
| Pick a weapon | 1 minigun, 2 bazooka, 3 flamethrower, 4 tazer |
| Pause | P, or the pause button |

On the test level the game takes input only while the stage has the focus: click the stage first.

## What the web version adds

All of these are listed, with the reasons, in [`docs/deviations.md`](docs/deviations.md):

- **Local high scores** with an optional name and the date, in place of the Miniclip portal's online box (DV6).
- **Local awards:** the game's 12 awards are kept in the browser, announced with the game's own "new award" voices
  and a banner, and listed in an AWARDS tab beside the high scores (DV11).
- **A volume slider** at the top right of the page (DV5).
- **DEBUG LEVEL and SETTINGS** on the main menu, in place of the portal links DOWNLOAD WALLPAPERS and PLAY MORE
  GAMES (DV7).
- **Settings:** hide the MINICLIP logo during play, and a **cheat mode** with an in-game menu: god mode, endless
  ammunition, infinite jetpack, full health, all weapons at the top level. Games played in cheat mode, or on the
  test level, save no scores (DV8).
- **The saved record height only goes up**; the original overwrote it with every game's height (DV1).
- **MAIN MENU on the pause screen**, to leave a game without waiting for game over (DV10).
- No browser menu on a right click over the game (DV9).
- The menu buttons, settings box, cheat menu, badges, MAIN MENU and high-score box are **drawn in the game**, with
  its own display classes, art and HUD font, not laid over it as page HTML (DV7).
- **A loading indicator** while the page downloads the game (about 14 MB), with the amount loaded so far, and a
  message if loading fails. Once loaded it becomes a **CLICK TO PLAY** start screen over the title screen:
  browsers allow sound only after a click or key press, so that press starts the music with the menu.
- **Link previews:** shared links show a card with the title screen (Open Graph and Twitter tags in
  `game/index.html`; the picture is made by `game/scripts/social-preview.mjs`).

Settings, scores and awards are kept in the browser's local storage. Nothing leaves the page: no login, no tracking.

## Checks

Run from `game/`:

| Command | What it checks |
|---|---|
| `npm run check` | All of the below, in order |
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint, no warnings allowed |
| `npm run format:check` | Prettier |
| `npm run cycles` | Import cycles that would break while modules load |
| `npm test` | Unit tests (Vitest) |
| `npm run smoke` | Builds the site and runs the browser smoke tests (Playwright) |

The smoke tests need the test browser once: `npm run browsers` installs it into `.tools/ms-playwright/`
(about 124 MB).

The originals must never change. To verify them against their checksums, from the project root:

```powershell
python -I -u tools/import_originals.py verify .
```

## Project layout

| Folder | What it holds |
|---|---|
| `game/` | The web game: Vite and TypeScript. `src/game/` is the ported game code, in the original's packages; `src/flash/` and `src/runtime/` are the small Flash-compatibility layer and the player (PixiJS); `src/services/` the local stand-ins for the portal; `src/extras/` and `src/testlevel/` the menu additions and the test level; `public/` the converted art and sound |
| `original/` | The game exactly as distributed: 32 SWFs, `waves.json`, art. Read-only, checked by SHA-256 ([`original/README.md`](original/README.md)) |
| `extracted/` | What came out of the SWFs: decompiled ActionScript 3, sounds, images, shapes. The baseline the port is read against |
| `reference/` | Captures of the original running in the Flash Player projector |
| `reports/` | Generated reports: inventory, census, Box2D comparisons, asset parity, the structural parity lint |
| `tools/` | Python and Node scripts for extraction, the asset pipeline, the census and the checks |
| `docs/` | The documentation (below) |
| `spike/` | The Phase 2 rendering spike |

## Playing the original

The original runs in the Adobe Flash Player 30 projector, which has to be supplied separately.
[`play-original.cmd`](play-original.cmd) opens the right copy of the game in it. The game needs a Flash Player
trust file for its folder, or it stops on a black screen; how it was set up, and what the projector changes on
the PC, is in [`docs/reference-run.md`](docs/reference-run.md).

## Documentation

| Document | About |
|---|---|
| [`PLAN.md`](PLAN.md) | The port plan, the phases and their results, the trap list, the working agreement |
| [`docs/architecture.md`](docs/architecture.md) | How the original game is built |
| [`docs/decisions.md`](docs/decisions.md) | The decisions taken, with the reasons (the stack, among others) |
| [`docs/deviations.md`](docs/deviations.md) | Every intended difference from the original |
| [`docs/port-conventions.md`](docs/port-conventions.md) | How ActionScript is translated: values, functions, constructors, events |
| [`docs/port-map.md`](docs/port-map.md) | The 572 original classes: ported, replaced or dropped, and the review status |
| [`docs/data-formats.md`](docs/data-formats.md) | `waves.json`, saved data, local storage |
| [`docs/asset-pipeline.md`](docs/asset-pipeline.md) | How the SWF art and sound become web assets |
| [`docs/extraction.md`](docs/extraction.md) | How the SWFs were extracted and decompiled |
| [`docs/toolchain.md`](docs/toolchain.md) | The tools, their versions and sources, and how to rebuild them |
| [`docs/test-level.md`](docs/test-level.md) | The test level |
| [`docs/reference-run.md`](docs/reference-run.md) | Running the original as a reference |
