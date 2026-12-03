# Toolchain

What is installed for this project, where it came from, and how to check or rebuild it.
Recorded at the end of Phase 0, 3 December 2026.

## Already on this PC (not installed by this project)

| Tool | Version | Used for |
|---|---|---|
| Node.js / npm | 24.11.0 / 11.6.1 | Build, tests, asset pipeline |
| Java (OpenJDK, `F:\development\jdk-17.0.12`) | 17.0.12 | Runs the JPEXS decompiler |
| Python | 3.13.7 | Inventory and import scripts in `tools/` |
| Git | 2.45.2 | Version control |
| bsdtar (`tar`, part of Windows) | 3.8.9 | Unpacking the downloaded archives, `.7z` included |

## Downloaded tools (`.tools/`, git-ignored)

Each archive was downloaded on 3 December 2026 after being approved one by one, checked against the SHA-256
that GitHub publishes for the release file, and unpacked into its own new folder. The archives are kept in
`.tools/downloads/`.

| Tool | Version reported by the tool | Unpacked to | Archive, bytes, SHA-256 |
|---|---|---|---|
| JPEXS Free Flash Decompiler | `v.26.6.0` | `.tools/jpexs/26.6.0/` | `ffdec_26.6.0.zip`, 23,557,555, `91ca988d223ba111e0c73b70b2c4929e1d042083cae9c5be13bf605c5f5c2615` |
| Ruffle desktop | `0.9.0-nightly.2026.12.2` (commit `4c33ae16`) | `.tools/ruffle/nightly-2026-12-02/desktop/` | `ruffle-nightly-2026_12_02-windows-x86_64.zip`, 21,736,131, `3a08bc2b64a86c338ec204c977474114b8ad0886fa3db816dd16ccc80766a35c` |
| Ruffle for the browser (self-hosted) | `@ruffle-rs/ruffle 0.9.0-nightly.2026.12.2` | `.tools/ruffle/nightly-2026-12-02/web/` | `ruffle-nightly-2026_12_02-web-selfhosted.zip`, 10,629,417, `7b340193f0974a63cfc85663f34c4763fd484dfc9fd38f866258130e253c0aba` |
| ffmpeg, ffprobe | `9.1-essentials_build-www.gyan.dev` | `.tools/ffmpeg/9.1/bin/` | `ffmpeg-9.1-essentials_build.7z`, 36,671,021, `835b9a733445ba7a56a37a26cf7bde84e2f3ce7da2a8ec984276bb2abb1b922c` |

One more archive is not a tool but reference source, downloaded on 3 December 2026 for Phase 1 after being
approved: the published source of the physics library that is compiled into the game.

| What | Version | Unpacked to | Archive, bytes, SHA-256 |
|---|---|---|---|
| Box2DFlash source | 2.1a (README: "v2.1 alpha, release 28 Mar 2010") | `.tools/box2dflash/2.1a/` | `Box2DFlashAS3_2.1a.zip` (on the server: `Box2DFlashAS3 2.1a.zip`), 582,172, `0c1e64f64117b31dd1618fb10c060e27616039ead4364b378cfe74b95f5ae1de` |

SourceForge shows no checksum for this file, so the SHA-256 above is the one measured after the download, not
one that was checked against a published value. The archive is only read (`tools/box2d_compare.py`); nothing
in it is run. It was unpacked with a script that refuses unsafe file names, not with `tar`.

The JavaScript physics library planned in PLAN.md 4.6 and its type descriptions were downloaded on
3 December 2026 at the owner's request, for the comparison with the game's Box2D. They are **not** installed
into `game/` and not part of the build yet; they lie in `.tools/` only to be read.

| What | Version | Unpacked to | Archive, bytes, SHA-256 |
|---|---|---|---|
| `box2dweb` (one file, `package/box2d.js`, 429,356 bytes) | 2.1.0-b, the registry's `latest`, published 25 August 2013; its `b2Settings.VERSION` is "2.1alpha" | `.tools/box2dweb/2.1.0-b/` | `box2dweb-2.1.0-b.tgz`, 61,639, `bfcac0986404e656345b01d1132fdc422cde20c1bd5abccd4d8aff93c64239b4` |
| `@types/box2d` (`box2d/index.d.ts`, 175,962 bytes) | 0.0.39, the registry's `latest`, published 7 November 2023 | `.tools/types-box2d/0.0.39/` | `types-box2d-0.0.39.tgz` (on the server: `box2d-0.0.39.tgz`), 29,384, `ab5bf3d53bc76a50cc4ae29f424a8b0ae3e0bfa6de5051593e760813f0af1e68` |

Both archives match the SHA-512 and SHA-1 that the npm registry lists for these versions. They were fetched
directly from the registry, without npm, and unpacked with a script that refuses unsafe file names and links.
Neither package declares an install script or a dependency. Licences as the packages state them: `box2dweb`
says "other" in `package.json` and carries the zlib notice (Erin Catto) in its README and at the top of
`box2d.js`; `@types/box2d` says MIT. The registry also has `box2dweb` 0.0.0, 2.1.0 and 2.1.0-a, all published
on the same day; they were not downloaded.

The rendering library for the Phase 2 spike was downloaded on 3 December 2026 after being approved. It is not
installed into `game/` with npm. Since Phase 3, `game/` uses this same copy: `vite.config.ts` points `pixi.js`
at `dist/pixi.mjs` (the self-contained ES module build) and `tsconfig.app.json` at `dist/pixi.js.d.ts`. That
stands until `pixi.js` becomes an npm dependency, which needs a download and so your approval. A fresh checkout
needs `.tools/pixi/8.23.0/` for the game to build.

| What | Version | Unpacked to | Archive, bytes, SHA-256 |
|---|---|---|---|
| `pixi.js` (3,899 files, 80,409,704 bytes unpacked; the spike uses `dist/pixi.js` and `dist/packages/advanced-blend-modes.js`, `unsafe-eval.js`) | 8.23.0 | `.tools/pixi/8.23.0/` | `.tools/downloads/pixi.js-8.23.0/pixi.js-8.23.0.tgz`, 16,724,496, `e0f016f60872f81449940b00bd359017c4de1a7071cdc2a6272325d9aa48689a` |

The archive matches the SHA-512 the npm registry lists for this version. It was fetched directly from the
registry, without npm, and unpacked with a script that refuses unsafe file names and links. Licence: MIT. Its
`package.json` declares no install script (only `prepare`, which npm does not run for registry installs); its
10 dependencies are bundled into the `dist/` files the spike uses, which import nothing.

Sources:

- `https://registry.npmjs.org/pixi.js/-/pixi.js-8.23.0.tgz`
- `https://sourceforge.net/projects/box2dflash/files/box2dflash/Box2DFlashAS3_2.1a/` (the Box2DFlash source)
- `https://registry.npmjs.org/box2dweb/-/box2dweb-2.1.0-b.tgz`
- `https://registry.npmjs.org/@types/box2d/-/box2d-0.0.39.tgz`
- `https://github.com/jindrapetrik/jpexs-decompiler/releases/download/version26.6.0/ffdec_26.6.0.zip`
- `https://github.com/ruffle-rs/ruffle/releases/download/nightly-2026-12-02/` (both Ruffle files)
- `https://github.com/GyanD/codexffmpeg/releases/download/9.1/ffmpeg-9.1-essentials_build.7z`

Notes:

- **JPEXS** is run as `java -jar .tools\jpexs\26.6.0\ffdec.jar ...` with the `APPDATA` environment variable
  pointed at `.tools\jpexs\home` for that one process. JPEXS keeps its settings and log under `APPDATA`; this
  keeps them inside the project (checked: nothing appeared in the real `AppData`). It needs
  `-Djava.io.tmpdir=.tools\jpexs\tmp` as well, see below. The help of this build is
  saved next to it: `.tools/jpexs/ffdec-26.6.0-help.txt` (command list) and `...-help-export.txt`,
  `...-help-swf2xml.txt`, `...-help-dumpSWF.txt`, `...-help-dumpAS3.txt`. Detailed help is
  `-help -<command>`. Every flag and format name planned in PLAN.md Appendix A is present in this build's
  `-export` help. Since Phase 1 the commands have been run (`tools/extract_swfs.py`). JPEXS also unpacks
  helper libraries into Java's temp folder; the script points that at `.tools\jpexs\tmp`, so they stay in
  the project too. How the extraction is run and what the decompiler gets wrong: `docs/extraction.md`.
- **Ruffle desktop**: only the portable `ruffle.exe` is used. The `setup.msi` in the same folder is never run
  (it would install system-wide). Whether Ruffle plays this game correctly is a Phase 2 question; so far it
  has only been asked for its version.
- **ffmpeg** is not needed before the audio work. On disk it is 329 MB (three large programs).

## JavaScript tools (`game/`)

Exact versions are pinned in `game/package.json`; the full tree of 136 packages (for Windows x64) with their
integrity hashes is in `game/package-lock.json`. None of the packages declares an install script, and they are
installed with `--ignore-scripts` anyway. `npm audit` on 3 December 2026: 0 known vulnerabilities.

| Package | Version | Role |
|---|---|---|
| typescript | 6.0.3 | Language, type check (`tsc -b`) |
| vite | 8.4.1 | Dev server and production build |
| vitest | 5.1.2 | Unit tests |
| @playwright/test | 1.65.2 | Browser smoke tests, later screenshot comparison |
| eslint, @eslint/js | 10.16.0, 10.0.1 | Lint |
| typescript-eslint | 8.74.0 | Lint rules that use type information |
| prettier | 3.10.1 | Formatting |
| @types/node | 24.19.4 | Types for the config files and the browser tests (not visible to game code) |
| globals | 17.15.0 | Global names for linting the two plain JavaScript files |

**Why TypeScript 6.0.3 and not 7.** typescript-eslint 8.74.0 supports TypeScript below 6.1 only. The lint rules
that need type information (unbound methods, forgotten `await`) are part of the safety net for the port, so
the compiler stays on the newest version they support. To revisit when typescript-eslint supports 7.

**Test browser.** Playwright's Chrome Headless Shell 159.0.8154.6 (build 1255), with its helpers ffmpeg 1013
and winldd 1007, from `https://cdn.playwright.dev/builds/cft/159.0.8154.6/win64/chrome-headless-shell-win64.zip`
(129,830,431 bytes; installed by Playwright's own installer). It lives in `.tools/ms-playwright/`, not in
the per-user folder Playwright uses by default: `game/scripts/pw.mjs` sets the location for every Playwright
command, so `npm run smoke` and `npm run browsers` always use the project's copy.

**Two TypeScript projects.** `tsconfig.app.json` covers `src/` and `tests/unit/` with browser types only, so
game code cannot use Node.js globals by accident. `tsconfig.node.json` covers the config files and
`tests/smoke/` with Node.js types.

## Commands (run in `game/`)

| Command | What it does |
|---|---|
| `npm run check` | The gate: type check, lint, format check, unit tests, browser smoke test. About 10 seconds |
| `npm run dev` | Dev server at `http://127.0.0.1:5317` |
| `npm run build`, `npm run preview` | Production build into `dist/`, served at `http://127.0.0.1:5318` |
| `npm run typecheck`, `lint`, `format:check`, `test`, `smoke` | The parts of the gate, one by one |
| `npm run format` | Reformat the files with Prettier |
| `npm run browsers` | Reinstall the test browser into `.tools/ms-playwright/` (downloads 124 MB) |

Originals check, from the project folder: `python -I -u tools/import_originals.py verify .`

## What the gate covers, and what it does not cover yet

`npm run check` passes on the empty project. Each part was also shown to fail on a planted fault, which was
removed afterwards:

| Check | Planted fault | Result |
|---|---|---|
| Type check, game code | A string assigned to a number; use of `process` in `src/` | Failed, both reported |
| Type check, Node-side code | A number assigned to a string in `tests/smoke/` | Failed |
| Lint with types | A forgotten `await` in `src/` and in `tests/smoke/`; a method detached from its object | Failed, all three reported |
| Format check | A badly formatted file | Failed |
| Unit tests | A wrong expectation | Failed |
| Smoke test | `console.error(...)` added to `src/main.ts` | Failed, naming the message |

Not in the gate yet, because there is nothing to check them against:

- **Parity tests** (extracted art and animation frames against the decompiler's renders) arrive with the asset
  pipeline, Phases 3 and 4.
- **Import-cycle lint rule** (trap 14 in PLAN.md) and the port-specific lint rules are added in Phase 2, when
  the port conventions are fixed.

## Where things are kept, and what is outside the project

Inside the project: the downloaded archives and tools (`.tools/`), the npm packages (`game/node_modules`), a
project-local npm cache holding exactly the 136 package files (`.tools/npm-cache`, 30 MB), the test browser,
and the JPEXS settings folder.

Outside the project: nothing is left. During Phase 0 two things had landed in npm's own cache folder
(`%LOCALAPPDATA%\npm-cache`). Both were taken out again on 3 December 2026 at the owner's request, into the
Recycle Bin:

- eleven npm debug logs. npm writes one there for every npm command that runs without a cache setting, and
  keeps the last ten;
- nine package descriptions (72 MB) fetched by the version lookups of 3 December, before the cache was
  redirected into the project. One of them, `typescript`, had replaced a copy that was already there since
  September; that older copy is in place again.

A third leftover was found during Phase 1 and taken out the same way on 3 December 2026, at the owner's
request: the first decompiler runs of Phase 0 (the ones that saved the help texts) set `APPDATA` but not
Java's temp folder, so the decompiler unpacked two helper libraries into `%TEMP%`:
`jansi-2.4.0-8ba60606b7438214-jansi.dll` (127,010 bytes) and a folder `jna-<user name>` holding
`jna1104500229587298235.dll` (194,560 bytes) and an empty marker file. All three are in the Recycle Bin now.
Every run through `tools/extract_swfs.py` passes `-Djava.io.tmpdir` pointing at `.tools\jpexs\tmp`, so the
libraries stay in the project. A decompiler run typed by hand needs that option too, next to `APPDATA`.

When npm is run for this project by the assistant, `npm_config_cache` is set to `.tools/npm-cache`, which
keeps both the cache and the logs inside the project. A plain `npm` command typed by hand still writes its
debug log to npm's own folder; that is npm's normal behaviour.

## Rebuilding from a clean checkout

1. `.tools/` is not in Git. Download the four archives above, check their SHA-256, unpack each into the
   folder named in the table (`tar -xf <archive> -C <folder>`; for ffmpeg add `--strip-components 1`).
   The Box2DFlash archive is needed only to repeat the Box2D comparison of Phase 1. The two npm archives
   (`box2dweb`, `@types/box2d`) are `.tgz` files with one top folder each; they are needed only for the
   comparison of PLAN.md 4.6.
2. In `game/`: `npm ci --ignore-scripts`, then `npm run browsers`.
   With the project's cache present, `npm ci --offline --ignore-scripts --cache ..\.tools\npm-cache` needs no
   network (tested).
3. `npm run check`, and the originals check above.

## Disk use (3 December 2026)

| Folder | Size |
|---|---|
| `.tools/ffmpeg` | 329 MB |
| `.tools/ms-playwright` | 291 MB |
| `.tools/downloads` | 89 MB |
| `.tools/box2dflash` | 3 MB |
| `.tools/box2dweb`, `.tools/types-box2d` | under 1 MB together |
| `.tools/ruffle` | 66 MB |
| `.tools/npm-cache` | 30 MB |
| `.tools/jpexs` | 27 MB |
| `game/node_modules` | 112 MB |
| `original/` | 14 MB |
| `extracted/` (Phase 1, 8,747 files) | 209 MB (218.7 million bytes) |
