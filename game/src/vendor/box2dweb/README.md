# box2dweb (vendored, altered)

The physics library of the port: box2dweb 2.1.0-b, a JavaScript conversion of Box2DFlash 2.1a, the library
compiled into the game (PLAN.md 4.6). Not formatted or linted by the project's tools; changed only by the tools
named below.

| File | What it is |
|---|---|
| `box2d.js` | `box2d.js` of the npm package box2dweb 2.1.0-b (sha256 `b44dc71a…addb8`), **altered** (see below). zlib licence, in the file's first comment, with the notice of alteration under it |
| `box2d-types.d.ts` | `index.d.ts` of @types/box2d 0.0.39, unchanged (sha256 `7c9aed6a…77dd`). MIT licence: `LICENSE-types` |
| `box2d.d.ts` | the module declaration (ours) |

## How `box2d.js` was made

1. `python -I -u tools/box2dweb_compare.py . .tools/box2dflash/2.1a/Source .tools/box2dweb/2.1.0-b/package/box2d.js reports/box2dweb .tools/scratch/box2dweb --write-edited <file>`
   writes the library with the four edits of `tools/box2dweb_differences.json` (the game's two changes to
   2.1a in `b2ContactFactory.Create` and `b2World.SolveTOI`, `b2DynamicTree.RayCast` as 2.1a has it, and the
   order of two lines in `b2Settings`), only when every difference from the game's code is accounted for.
   Output on 3 December 2026: sha256 `17ed020b8e276bf15c55a53ff1a4710a022871bd2803a70187648cce84910e55`.
2. `python -I -u tools/box2dweb_vendor.py . <that file> box2d.js` gives the 45 int, uint and Boolean fields
   that ActionScript starts at 0 or false (and the library left undefined) their starting value, exports the
   library as an ES module, and adds the notice of alteration. Output: sha256
   `5617340668d454280af8cffc15bcc7ae9499d2874629206a581ebc0dd253d411`.

Tests: `tests/unit/box2d.test.ts` (the constants, the starting values, and the game's two changes).
