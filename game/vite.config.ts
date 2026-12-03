import path from 'node:path';
import { defineConfig } from 'vitest/config';

// PixiJS 8.23.0 is the copy unpacked in .tools/pixi (docs/toolchain.md): its self-contained ES module build.
// It replaces an npm dependency until pixi.js is installed with npm, which needs a download.
export const pixiAlias = {
  'pixi.js': path.resolve(import.meta.dirname, '../.tools/pixi/8.23.0/package/dist/pixi.mjs'),
};

export default defineConfig({
  // Relative asset paths, so the built game runs from any folder of a web server.
  base: './',
  resolve: { alias: pixiAlias },
  // Fixed address and ports: the smoke tests and the comparison tooling rely on them.
  server: { host: '127.0.0.1', port: 5317, strictPort: true },
  preview: { host: '127.0.0.1', port: 5318, strictPort: true },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
